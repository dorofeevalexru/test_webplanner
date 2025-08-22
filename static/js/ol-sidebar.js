
class Sidebar extends ol.control.Control {
    constructor(settings = {}) {
        const defaults = {
            element: null,
            position: 'left',
            tab_move: 'sidebar-move',
            relative_controls: []
        };

        const options = { ...defaults, ...settings };
        const element = document.getElementById(options.element);

        if (!element) {
            throw new Error(`Element with ID "${options.element}" not found`);
        }

        super({ element: element, target: options.target });

        this.options = options;
        this.sidebar = element;
        this.isResizing = false;
        this.currentSize = null;
        this.minSize = 200;

        this.initSidebar();
    }

    initSidebar() {
        // Добавляем класс позиции
        this.sidebar.classList.add(`sidebar-${this.options.position}`);

        // Инициализируем переменные
        this.tabsSelector = "[role='tab']";
        this.barSelector = ".sidebar-pane";
        this.closeBarClass = "sidebar-close";
        this.activeClass = "active";
        this.collapsedClass = "collapsed";
        this.disableClass = "disabled";
        this.changeSizeTab = "sidebar-move";
        this.resetSizeTab = "sidebar-reset";

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Обработчики для табов
        const tabs = this.sidebar.querySelectorAll(this.tabsSelector);
        tabs.forEach(tab => {
            tab.addEventListener("click", this.tabClick.bind(this));
        });

        // Обработчики для кнопок
        const closeTab = this.sidebar.querySelector("." + this.closeBarClass);
        if (closeTab) {
            closeTab.addEventListener("click", this.close.bind(this));
        }

        const resetTab = this.sidebar.querySelector("." + this.resetSizeTab);
        if (resetTab) {
            resetTab.setAttribute('hidden', '');
            resetTab.addEventListener("click", this.resetSize.bind(this));
        }

        const moveTab = this.sidebar.querySelector("." + this.changeSizeTab);
        if (moveTab) {
            moveTab.addEventListener('mousedown', this.startResize.bind(this));
        }

        // Глобальные обработчики
        document.addEventListener('mousemove', this.resize.bind(this));
        document.addEventListener('mouseup', this.stopResize.bind(this));
    }

    tabClick(event) {
        event.preventDefault();
        const element = event.currentTarget;

        if (element.classList.contains(this.activeClass)) {
            this.close();
        } else if (element.classList.contains(this.closeBarClass)) {
            this.close();
        } else if (!element.classList.contains(this.disableClass)) {
            this.open(element);
        }
    }

    open(target) {
        // Получаем индекс кликнутого таба
        const index = Array.from(target.parentElement.children).indexOf(target);
        const panes = this.sidebar.querySelectorAll(this.barSelector);
        
        if (index >= panes.length) return;

        const pane = panes[index];

        // Убираем активные классы
        this.sidebar.querySelectorAll(this.tabsSelector).forEach(tab => {
            tab.classList.remove(this.activeClass);
        });
        this.sidebar.querySelectorAll(this.barSelector).forEach(pane => {
            pane.classList.remove(this.activeClass);
        });

        // Добавляем активные классы
        target.classList.add(this.activeClass);
        pane.classList.add(this.activeClass);

        // Открываем сайдбар
        this.sidebar.classList.remove(this.collapsedClass);

        if (this.currentSize !== null) {
            this.sidebar.style.width = `${this.currentSize}px`;
        }

        return this;
    }

    close() {
        if (this.currentSize !== null) {
            this.sidebar.style.width = '';
        }
        this.sidebar.classList.add(this.collapsedClass);
        this.sidebar.querySelectorAll(this.tabsSelector).forEach(tab => {
            tab.classList.remove(this.activeClass);
        });
    }

    startResize(e) {
        this.isResizing = true;
        this.sidebar.classList.add('no-transition');
        e.preventDefault();
    }

    resize(e) {
        if (!this.isResizing) return;

        const resetTab = this.sidebar.querySelector("." + this.resetSizeTab);
        if (resetTab) {
            resetTab.removeAttribute('hidden');
        }

        this.currentSize = e.clientX - this.sidebar.getBoundingClientRect().left;
        
        if (this.currentSize > this.minSize) {
            this.sidebar.style.width = `${this.currentSize}px`;
            this.updateRelativeControls(this.currentSize);
        }
    }

    stopResize() {
        this.isResizing = false;
        this.sidebar.classList.remove('no-transition');
    }

    resetSize() {
        const resetTab = this.sidebar.querySelector("." + this.resetSizeTab);
        if (resetTab) {
            resetTab.setAttribute('hidden', '');
        }
        
        this.sidebar.style.width = '';
        this.currentSize = null;
        this.isResizing = false;
    }

    updateRelativeControls(leftShift) {
        this.options.relative_controls.forEach(controlSelector => {
            const elements = document.querySelectorAll(controlSelector);
            elements.forEach(element => {
                if (this.options.position === 'left') {
                    element.style.marginLeft = `${leftShift + 10}px`;
                } else {
                    element.style.marginRight = `${leftShift + 10}px`;
                }
            });
        });
    }

    setMap(map) {
        super.setMap(map);
        // После привязки к карте обновляем контролы
        if (map && this.currentSize) {
            this.updateRelativeControls(this.currentSize);
        }
    }
}