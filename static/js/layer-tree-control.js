(function() {
    'use strict';

    let map;
    const olLayersById = {};
    let projectConfig = {}; // загружаться динамически

    function init(olMap) {
        if (!olMap) {
            console.error('Map not provided for LayerTreeControl');
            return;
        }

        map = olMap;
        const layerTreeContainer = document.getElementById('layerTreeContainer');
        
        if (!layerTreeContainer) {
            console.error('Layer tree container not found');
            return;
        }

        // Загрузка конфигурацию из внешнего файла
        loadLayerConfig()
            .then(config => {
                projectConfig = config;
                renderLayerTree(projectConfig.nodes, layerTreeContainer);
                console.log('Layer tree initialized with external config');
            })
            .catch(error => {
                console.error('Error loading layer config:', error);
                showError(layerTreeContainer, 'Не удалось загрузить конфигурацию слоев');
            });
    }

   async function loadLayerConfig() {
    try {
        // Проба разных путей к файлу
        const paths = [
            '/static/config/layer-config.json',
            './static/config/layer-config.json',
            '../config/layer-config.json',
            'layer-config.json'
        ];
        
        let config = null;
        let lastError = null;
        
        // Проба всех возможных путей
        for (const path of paths) {
            try {
                const response = await fetch(path);
                if (response.ok) {
                    config = await response.json();
                    console.log('Config loaded from:', path);
                    break;
                }
            } catch (error) {
                lastError = error;
                console.warn('Failed to load from:', path, error);
            }
        }
        
        if (!config) {
            throw lastError || new Error('All config paths failed');
        }
        
        return config;
        
    } catch (error) {
        console.error('Failed to load layer config:', error);
        return getFallbackConfig();
    }
}
    function getFallbackConfig() {
        console.warn('Using fallback layer configuration');
        return {
            "name": "Fallback Config",
            "nodes": [
                {
                    "layers": null,
                    "name": "Пример группы",
                    "nodes": [
                        {
                            "layers": "example:test_layer",
                            "name": "Тестовый слой",
                            "nodes": [],
                            "opened": true,
                            "server": "geoserver",
                            "service": "wfs",
                            "type": "polygon",
                            "url": "http://localhost:8080/geoserver/wfs",
                            "visible": true
                        }
                    ],
                    "opened": true,
                    "type": "group",
                    "visible": true
                }
            ]
        };
    }

    function showError(container, message) {
        container.innerHTML = `
            <div class="layer-tree-error">
                <div class="error-icon">⚠️</div>
                <div class="error-message">${message}</div>
                <button class="error-retry" onclick="window.LayerTreeControl.retryLoad()">
                    Попробовать снова
                </button>
            </div>
        `;
    }

    function renderLayerTree(nodes, container) {
        if (!nodes || nodes.length === 0) {
            container.innerHTML = '<div class="layer-tree-empty">Нет слоев для отображения</div>';
            return;
        }

        const ul = document.createElement('ul');
        ul.className = 'layer-tree';

        nodes.forEach(node => {
            try {
                const li = createTreeNode(node);
                ul.appendChild(li);
            } catch (error) {
                console.error('Error creating tree node:', node.name, error);
            }
        });

        container.innerHTML = '';
        container.appendChild(ul);
    }

    function createTreeNode(node) {
        const li = document.createElement('li');
        li.dataset.nodeName = node.name;

        if (node.nodes && node.nodes.length > 0) {
            // Это группа
            createGroupNode(li, node);
        } else {
            // Это слой
            createLayerNode(li, node);
        }

        return li;
    }

    function createGroupNode(li, node) {
        li.classList.add('group');
        const isExpanded = node.opened || false;
        
        li.innerHTML = `
            <span class="group-toggle"><i class="fas fa-caret-${isExpanded ? 'down' : 'right'}"></i></span>
            <input type="checkbox" id="group-${node.name}" ${node.visible ? 'checked' : ''}>
            <label for="group-${node.name}">${node.name}</label>
        `;

        const checkbox = li.querySelector('input');
        checkbox.addEventListener('change', (e) => {
            setGroupVisibility(node, e.target.checked);
        });

        const toggleIcon = li.querySelector('.group-toggle i');
        const subContainer = document.createElement('ul');
        subContainer.style.display = isExpanded ? 'block' : 'none';

        if (node.nodes && node.nodes.length > 0) {
            renderLayerTree(node.nodes, subContainer);
            li.appendChild(subContainer);
        }

        toggleIcon.addEventListener('click', () => {
            const isExpanded = subContainer.style.display === 'block';
            subContainer.style.display = isExpanded ? 'none' : 'block';
            toggleIcon.className = isExpanded ? 
                'fas fa-caret-right' : 'fas fa-caret-down';
        });
    }

    function createLayerNode(li, node) {
        li.classList.add('layer');
        const typeIcon = getLayerTypeIcon(node.type);
        const layerId = node.layers || node.name.replace(/\s+/g, '-');
        
        li.innerHTML = `
            <input type="checkbox" id="layer-${layerId}" ${node.visible ? 'checked' : ''}>
            <span class="layer-type-icon">${typeIcon}</span>
            <label for="layer-${layerId}" title="${node.layers || node.name}">${node.name}</label>
        `;

        const checkbox = li.querySelector('input');
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                addLayerToMap(node);
            } else {
                removeLayerFromMap(node);
            }
        });

        if (node.visible) {
            addLayerToMap(node);
        }
    }

    function getLayerTypeIcon(type) {
        const icons = {
            'point': '<i class="fas fa-map-marker-alt"></i>',
            'line': '<i class="fas fa-minus"></i>',
            'polygon': '<i class="fas fa-vector-square"></i>',
            'raster': '<i class="fas fa-image"></i>'
        };
        return icons[type] || '<i class="fas fa-layer-group"></i>';
    }

    function setGroupVisibility(node, isVisible) {
        if (node.nodes) {
            node.nodes.forEach(childNode => {
                setGroupVisibility(childNode, isVisible);
            });
        } else {
            const layerId = node.layers || node.name.replace(/\s+/g, '-');
            const checkbox = document.querySelector(`#layer-${layerId}`);
            if (checkbox) {
                checkbox.checked = isVisible;
                if (isVisible) {
                    addLayerToMap(node);
                } else {
                    removeLayerFromMap(node);
                }
            }
        }
    }

    function addLayerToMap(nodeConfig) {
        const layerId = nodeConfig.layers || nodeConfig.name.replace(/\s+/g, '-');
        
        if (olLayersById[layerId]) {
            olLayersById[layerId].setVisible(true);
            return;
        }

        let olLayer;

        try {
            if (nodeConfig.service === 'wms') {
                olLayer = createWMSLayer(nodeConfig);
            } else if (nodeConfig.service === 'wfs') {
                olLayer = createWFSLayer(nodeConfig);
            }

            if (olLayer) {
                olLayersById[layerId] = olLayer;
                map.addLayer(olLayer);
                console.log('Layer added:', nodeConfig.name);
            }
        } catch (error) {
            console.error('Error creating layer:', nodeConfig.name, error);
        }
    }

    function createWMSLayer(nodeConfig) {
        return new ol.layer.Tile({
            source: new ol.source.TileWMS({
                url: nodeConfig.url,
                params: {
                    'LAYERS': nodeConfig.layers,
                    'TILED': true,
                    'TRANSPARENT': true
                },
                serverType: 'geoserver',
                crossOrigin: 'anonymous',
                transition: 0
            }),
            visible: true,
            opacity: 0.8,
            name: nodeConfig.name
        });
    }

    function createWFSLayer(nodeConfig) {
        const vectorSource = new ol.source.Vector({
            format: new ol.format.GeoJSON(),
            url: function() {
                return `${nodeConfig.url}?service=WFS&version=1.1.0&request=GetFeature&typename=${nodeConfig.layers}&outputFormat=application/json&srsname=EPSG:3857`;
            },
            strategy: ol.loadingstrategy.bbox
        });

        const style = new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: 'blue',
                width: 2
            }),
            fill: new ol.style.Fill({
                color: 'rgba(0, 0, 255, 0.1)'
            })
        });

        return new ol.layer.Vector({
            source: vectorSource,
            visible: true,
            style: style,
            name: nodeConfig.name
        });
    }

    function removeLayerFromMap(nodeConfig) {
        const layerId = nodeConfig.layers || nodeConfig.name.replace(/\s+/g, '-');
        const olLayer = olLayersById[layerId];
        if (olLayer) {
            olLayer.setVisible(false);
        }
    }

    // Делание функции init доступной глобально
    window.LayerTreeControl = { init };

})();