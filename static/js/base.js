
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log('Initializing application...');
        
        // Создаем карту первой
        const map = createMap();
        
        // Инициализируем контролы
        const basemapControl = new BaseMapControl();
        const sidebar = new Sidebar({
            element: 'sidebar', 
            position: 'left', 
            relative_controls: ['.ol-zoom', '.ol-scale-line']
        });
        
        // Добавляем контролы на карту
        map.addControl(basemapControl);
        map.addControl(sidebar);
        
        // Инициализация Layer Tree
        if (window.LayerTreeControl) {
            window.LayerTreeControl.init(map);
        }
        
        // Настройка базовых слоев
        basemapControl.fillBaseMap('base-layer-map-setting');
        
        // Инициализация OLCesium
        initOLCesium(map);
        
        // Инициализация WebPlanner
        initWebPlanner(map);
        
        // Инициализация бургер-меню
        initBurgerMenu();
        
        console.log('Application initialized successfully');
        
    } catch (error) {
        console.error('Failed to initialize application:', error);
    }
});

function createMap() {
    return new ol.Map({
        target: 'map',
        layers: [],
        view: new ol.View({
            center: ol.proj.fromLonLat([30.19, 59.95]),
            zoom: 4
        }),
        controls: [
            new ol.control.Zoom(),
            new ol.control.Rotate(),
            new ol.control.ScaleLine()
        ]
    });
}

function initOLCesium(map) {
    try {
        const ol3d = new olcs.OLCesium({
            map: map,
            target: 'map',
            stopOpenLayersEventsPropagation: false
        });

        // Перемещение элементов для 3D карты
        const mapRoot = document.getElementById('map');
        const mapElem = mapRoot.children[0];
        const cesiumElem = mapRoot.children[1];
        const referenceNode = mapElem.children[2];
        mapElem.insertBefore(cesiumElem, referenceNode);

        // Переключение 2D/3D
        const toggle = document.getElementById('toggle3d');
        if (toggle) {
            toggle.addEventListener("change", function() {
                ol3d.setEnabled(this.checked);
            });
        }
        
    } catch (error) {
        console.warn('OLCesium initialization failed:', error);
    }
}

// В функцию initWebPlanner проверка:
function initWebPlanner(map) {
    try {
        // Проверяем, нужен ли WebPlanner
        const hasSatelliteSelect = document.getElementById('satelliteSelect');
        const hasScheduleTable = document.getElementById('scheduleTable');
        
        if (hasSatelliteSelect || hasScheduleTable) {
            if (typeof WebPlanner !== 'undefined') {
                window.planner = new WebPlanner(map, "satelliteSelect", "scheduleTable");
            } else {
                console.warn('WebPlanner is not available');
            }
        }
    } catch (error) {
        console.warn('WebPlanner initialization failed:', error);
    }
}

function initBurgerMenu() {
    const burgerBtn = document.querySelector('.burger-btn');
    const navPanel = document.querySelector('.nav_panel');

    if (burgerBtn && navPanel) {
        burgerBtn.addEventListener('click', () => {
            navPanel.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (navPanel.classList.contains('active') && 
                !e.target.closest('.nav_panel') && 
                !e.target.closest('.burger-btn')) {
                navPanel.classList.remove('active');
            }
        });
    }
}
// Функция для принудительного обновления размеров сайдбара
function fixSidebarScroll() {
    const sidebarPanes = document.querySelectorAll('.sidebar-pane');
    const containers = ['#layerTreeContainer', '#scheduleTable'];
    
    containers.forEach(selector => {
        const container = document.querySelector(selector);
        if (container) {
            // Принудительно обновляем прокрутку
            container.style.overflow = 'hidden';
            setTimeout(() => {
                container.style.overflow = 'auto';
                
                // Принудительно вызываем пересчет layout
                const scrollHeight = container.scrollHeight;
                container.scrollTop = 1;
                container.scrollTop = 0;
            }, 100);
        }
    });
}

// Вызываем при загрузке и изменениях
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(fixSidebarScroll, 500);
    
    // Также при открытии/закрытии сайдбара
    const sidebarTabs = document.querySelectorAll('.sidebar-tab');
    sidebarTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            setTimeout(fixSidebarScroll, 300);
        });
    });
});

// Обновление при изменении размера
window.addEventListener('resize', fixSidebarScroll);

// Вызываем после загрузки и при изменении размера
document.addEventListener('DOMContentLoaded', fixSidebarSizes);
window.addEventListener('resize', fixSidebarSizes);

// Также в обработчике бургер-меню 
if (burgerBtn && navPanel) {
    burgerBtn.addEventListener('click', () => {
        navPanel.classList.toggle('active');
        setTimeout(fixSidebarSizes, 300); 
    });
}