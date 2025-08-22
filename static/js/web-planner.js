
class WebPlanner {
    constructor(map, selectBoxId = undefined, scheduleTableId = undefined) {
        if (!map) {
            console.error('Map is required for WebPlanner');
            return;
        }

        // Общие настройки
        this.map = map;
        this.updateTimer = null;
        this.activeSatellite = {};
        this.updateTime = 1000; 
        this.degreeKm = 111;

        // Настройки отображения
        this.geodesicCalc = false;
        this.showIcon = true;

        // Данные
        this.satellitesData = {};
        this.schedule = [];
        this.station = { lon: null, lat: null, radius: null, seat_angle: 25 };
        this.satellitesOrbit = {};

        // Интервалы орбит
        this.intervalFuture = 60; // minutes
        this.intervalPast = 60; // minutes
        this.intervalStep = 0.25; // minutes

        // UI элементы
        this.ui = {
            selectBoxId: selectBoxId,
            scheduleTableId: scheduleTableId,
            table: null
        };

        // Инициализация
        this.initStyles();
        this.init().catch(error => {
            console.error('WebPlanner initialization failed:', error);
        });
    }

    async init() {
        try {
            await this.loadStationData();
            this.drawStation();
            
            if (this.station.lon !== null) {
                this.map.getView().setCenter(ol.proj.fromLonLat([this.station.lon, this.station.lat]));
            }

            await this.loadSatellitesData();
            this.setUISatelliteSelect(this.ui.selectBoxId);
            this.initSatelliteVectorOrbit();

            await this.loadSchedule();
            this.setUIScheduleTable(this.ui.scheduleTableId);
            this.initFramePolygon();

            this.drawDefaultSatellites();
            this.drawStationReceivingRadius();

        } catch (error) {
            console.error('WebPlanner init error:', error);
        }
    }

    initStyles() {
        // Стиль станции
        this.style = {
            stationMaxCircle: new ol.style.Style({
                stroke: new ol.style.Stroke({ color: 'rgba(0, 0, 255, 0.05)', width: 2, lineDash: [10, 10] }),
                fill: new ol.style.Fill({ color: 'rgba(0, 0, 255, 0.05)' })
            }),
            stationCircle: new ol.style.Style({
                stroke: new ol.style.Stroke({ color: 'rgba(230, 0, 230, 0.5)', width: 2, lineDash: [10, 10] }),
                fill: new ol.style.Fill({ color: 'rgba(0, 0, 255, 0.1)' })
            }),
            stationPoint: new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 4,
                    fill: new ol.style.Fill({ color: 'red' }),
                    stroke: new ol.style.Stroke({ color: 'blue', width: 1 }),
                }),
            })
        };
    }

    initSatelliteVectorOrbit() {
        for (const [satelliteName, satelliteData] of Object.entries(this.satellitesData)) {
            const vectorSource = new ol.source.Vector();
            const vectorLayer = new ol.layer.Vector({ source: vectorSource });

            this.satellitesOrbit[satelliteName] = {
                satellitePoint: new ol.Feature(),
                futureOrbit: new ol.Feature(),
                pastOrbit: new ol.Feature(),
                vectorLayer: vectorLayer
            };

            // Добавляем features в источник
            vectorSource.addFeature(this.satellitesOrbit[satelliteName].satellitePoint);
            vectorSource.addFeature(this.satellitesOrbit[satelliteName].pastOrbit);
            vectorSource.addFeature(this.satellitesOrbit[satelliteName].futureOrbit);

            // Добавляем слой на карту
            this.map.addLayer(vectorLayer);
        }
    }

    initFramePolygon() {
        const vectorSource = new ol.source.Vector();
        const vectorLayer = new ol.layer.Vector({ source: vectorSource });

        this.imagePolygonFeature = new ol.Feature();
        this.imagePolygonFeature2 = new ol.Feature();

        vectorSource.addFeature(this.imagePolygonFeature);
        vectorSource.addFeature(this.imagePolygonFeature2);

        this.map.addLayer(vectorLayer);
    }

    // Загрузка данных
    async loadStationData() {
        try {
            // Заглушка для демонстрации ( потом замена апи на реальный адрес)
            this.station = { 
                lon: 30.19, 
                lat: 59.95, 
                radius: 1000, 
                seat_angle: 25 
            };
        } catch (error) {
            console.warn('Failed to load station data:', error);
        }
    }

    async loadSatellitesData() {
        try {
            // Заглушка для демонстрации
            this.satellitesData = {
                'Satellite1': {
                    tle: ['line1', 'line2'],
                    height: 500,
                    width: 1000,
                    icon: '/static/icons/satellite.png'
                }
            };
        } catch (error) {
            console.warn('Failed to load satellites data:', error);
        }
    }

    async loadSchedule() {
        try {
            // Заглушка для демонстрации
            this.schedule = [
                { id: 0, name: 'Satellite1', start_date: new Date(), end_date: new Date(Date.now() + 3600000) }
            ];
        } catch (error) {
            console.warn('Failed to load schedule:', error);
        }
    }

    // UI методы
    setUISatelliteSelect(selectboxId) {
        if (!selectboxId) return;

        const select = document.getElementById(selectboxId);
        if (!select) return;

        select.innerHTML = '';

        for (const satelliteName in this.satellitesData) {
            const option = document.createElement('option');
            option.value = satelliteName;
            option.textContent = satelliteName;
            select.appendChild(option);
        }

        select.addEventListener('change', () => {
            this.changeActiveSatellite(select.value);
        });
    }

    setUIScheduleTable(tableId) {
        if (!tableId) return;

        const tableElement = document.getElementById(tableId);
        if (!tableElement) return;

        // Простая реализация таблицы без Tabulator
        tableElement.innerHTML = `
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr>
                        <th style="border: 1px solid #ccc; padding: 8px;">Спутник</th>
                        <th style="border: 1px solid #ccc; padding: 8px;">Начало</th>
                        <th style="border: 1px solid #ccc; padding: 8px;">Конец</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.schedule.map(item => `
                        <tr>
                            <td style="border: 1px solid #ccc; padding: 8px;">${item.name}</td>
                            <td style="border: 1px solid #ccc; padding: 8px;">${item.start_date.toLocaleTimeString()}</td>
                            <td style="border: 1px solid #ccc; padding: 8px;">${item.end_date.toLocaleTimeString()}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    // Основные методы
    drawStation() {
        if (!this.station.lon || !this.station.radius) {
            console.log('Station coordinates not defined');
            return;
        }

        const coords = [this.station.lon, this.station.lat];
        const center = ol.proj.fromLonLat(coords);

        // Точка станции
        const stationFeature = new ol.Feature({
            geometry: new ol.geom.Point(center)
        });
        stationFeature.setStyle(this.style.stationPoint);

        // Круг радиуса
        const circleFeature = new ol.Feature({
            geometry: new ol.geom.Circle(center, this.station.radius * 1000)
        });
        circleFeature.setStyle(this.style.stationMaxCircle);

        const vectorSource = new ol.source.Vector({
            features: [stationFeature, circleFeature]
        });
        const vectorLayer = new ol.layer.Vector({ source: vectorSource });

        this.map.addLayer(vectorLayer);
    }

    drawStationReceivingRadius() {
        console.log('Drawing station receiving radius');
        // Реализация расчета и отрисовки радиуса приема
    }

    drawDefaultSatellites() {
        if (Object.keys(this.satellitesData).length > 0) {
            const firstSatellite = Object.keys(this.satellitesData)[0];
            this.activeSatellite = { name: firstSatellite };
            this.changeActiveSatellite(firstSatellite);
        }

        // Запускаем обновление орбит
        this.startOrbitUpdates();
    }

    startOrbitUpdates() {
        if (this.updateTimer) {
            clearInterval(this.updateTimer);
        }

        this.updateTimer = setInterval(() => {
            this.updateOrbits();
        }, this.updateTime);
    }

    updateOrbits() {
        console.log('Updating satellite orbits');
        // Реализация обновления позиций спутников
    }

    changeActiveSatellite(satelliteName) {
        console.log('Changing active satellite to:', satelliteName);
        this.activeSatellite = { name: satelliteName };
        
        if (this.ui.selectBoxId) {
            const select = document.getElementById(this.ui.selectBoxId);
            if (select) {
                select.value = satelliteName;
            }
        }
    }

    // Вспомогательные методы
    destroy() {
        if (this.updateTimer) {
            clearInterval(this.updateTimer);
        }
        
        // Очистка слоев
        Object.values(this.satellitesOrbit).forEach(satellite => {
            if (satellite.vectorLayer) {
                this.map.removeLayer(satellite.vectorLayer);
            }
        });
    }
}