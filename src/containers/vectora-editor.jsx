import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, injectIntl, intlShape} from 'react-intl';
import styles from './vectora-editor.css';

const messages = defineMessages({
    loading: {
        id: 'gui.vectoraEditor.loading',
        defaultMessage: 'Loading Vectora…',
        description: 'Shown while the Vectora vector costume editor boots inside the costume panel'
    },
    errorTitle: {
        id: 'gui.vectoraEditor.errorTitle',
        defaultMessage: 'Vectora could not open this costume.',
        description: 'Error heading when a Scratch SVG costume cannot be loaded into Vectora'
    },
    importNotes: {
        id: 'gui.vectoraEditor.importNotes',
        defaultMessage: '{count, plural, one {# import note} other {# import notes}}',
        description: 'Badge showing how many SVG conversion notes Vectora produced'
    },
    frameTitle: {
        id: 'gui.vectoraEditor.frameTitle',
        defaultMessage: 'Vectora vector costume editor',
        description: 'Accessible title for the embedded Vectora editor iframe'
    },
    rotationCenter: {
        id: 'gui.vectoraEditor.rotationCenter',
        defaultMessage: 'Rotation center',
        description: 'Label of the crosshair marking the costume rotation center'
    }
});

const VECTORA_PATH = `${process.env.ROOT || ''}vectora/index.html?scratch=1&fresh=1`;
const PRESERVE_TAGS = 'filter,mask,clipPath,pattern,foreignObject';
const ZH_CHROME = {
    menus: {Edit: '编辑', Object: '对象', Type: '文字', Select: '选择'},
    labels: {Stroke: '描边', Opacity: '不透明度'},
    commands: {
        'undo': '撤销',
        'redo': '重做',
        'cut': '剪切',
        'copy': '复制',
        'paste': '粘贴',
        'duplicate': '创建副本',
        'delete': '删除',
        'group': '组合',
        'ungroup': '取消组合',
        'front': '移到最前',
        'back': '移到最后',
        'forward': '前移一层',
        'backward': '后移一层',
        'boolean-union': '合并',
        'boolean-subtract': '减去顶层',
        'boolean-intersect': '交集',
        'boolean-xor': '排除',
        'expand': '转换为路径',
        'outline-stroke': '描边转轮廓',
        'simplify': '简化路径',
        'close-path': '闭合/断开路径',
        'flip-h': '水平翻转',
        'flip-v': '垂直翻转',
        'lock': '锁定',
        'unlock-all': '全部解锁',
        'select-all': '全选',
        'deselect': '取消选择',
        'invert-selection': '反选',
        'same-fill': '选择相同填充',
        'zoom-in': '放大',
        'zoom-out': '缩小',
        'fit-board': '适合画板',
        'fit-all': '适合全部',
        'fit-selection': '适合选区',
        'actual-size': '实际大小',
        'outline': '轮廓/预览',
        'trim': '裁剪视图',
        'grid': '网格',
        'grid-snap': '网格吸附',
        'smart-guides': '智能参考线',
        'show-guides': '显示参考线',
        'lock-guides': '锁定参考线',
        'clear-guides': '清除参考线',
        'palette': '搜索命令',
        'theme': '切换主题',
        'new-layer': '新建图层',
        'bold': '粗体',
        'italic': '斜体',
        'tool-text': '文字工具',
        'focus-type': '字符设置'
    },
    tools: {
        select: ['选择', '单击选择，拖动移动，按住 Shift 加选。'],
        direct: ['直接选择', '拖动锚点或贝塞尔手柄，双击线段添加锚点。'],
        pen: ['钢笔', '单击创建角点，拖动创建曲线，回车结束。'],
        pencil: ['铅笔', '拖动绘制自由路径。'],
        brush: ['画笔', '拖动绘制平滑矢量笔触。'],
        rect: ['矩形', '拖动绘制，按住 Shift 画正方形。'],
        ellipse: ['椭圆', '拖动绘制，按住 Shift 画正圆。'],
        polygon: ['多边形', '拖动绘制，方向键改变边数。'],
        star: ['星形', '拖动绘制，方向键改变角数。'],
        line: ['线段', '拖动绘制，按住 Shift 吸附 45 度。'],
        text: ['文字', '单击添加可编辑文字，双击现有文字编辑。'],
        gradient: ['渐变', '在选中对象上拖动设置线性渐变角度。'],
        eyedropper: ['取色器', '单击图形复制其填充和描边。'],
        erase: ['对象橡皮', '拖过对象将其整体删除。'],
        artboard: ['画板', '拖动移动画板，Shift 拖动新建画板。'],
        hand: ['抓手', '拖动画布平移。'],
        zoom: ['缩放', '单击放大，Alt 单击缩小。'],
        rotate: ['旋转', '拖动旋转选区，Shift 吸附 15 度。']
    },
    misc: {
        hint: '<kbd>V</kbd> 选择 <span>·</span><kbd>P</kbd> 钢笔 <span>·</span><kbd>Space</kbd> 平移',
        objects: n => `${n} 个对象`,
        layerSearch: '查找对象…',
        zoom: '缩放',
        board: '画板',
        selectionButtons: {group: '组合', duplicate: '创建副本', front: '移到最前', delete: '删除'}
    }
};

const readColor = name => {
    if (typeof document === 'undefined') return '';
    return getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
};

const getPalette = isDark => {
    const accent = readColor('--looks-secondary') || (isDark ? '#c4a7ff' : '#855cd6');
    const motion = readColor('--motion-primary') || '#4c97ff';
    const text = readColor('--text-primary') || (isDark ? '#eeeeee' : '#575e75');
    const assets = readColor('--assets-background') || (isDark ? '#111111' : '#ffffff');
    const secondary = readColor('--ui-secondary') || (isDark ? '#1e1e1e' : '#e9f1fc');
    const tertiary = readColor('--ui-tertiary') || (isDark ? '#2e2e2e' : '#d9e3f2');
    return isDark ? {
        bg: '#111111',
        panel: secondary,
        panelAlt: '#181818',
        panelRaised: '#2e2e2e',
        border: '#333333',
        borderSoft: '#444548',
        text,
        muted: '#b9b9b9',
        dim: '#888888',
        field: assets,
        hover: '#2e2e2e',
        accent,
        accentDim: 'rgba(196, 167, 255, .24)',
        blue: motion
    } : {
        bg: tertiary,
        panel: assets,
        panelAlt: secondary,
        panelRaised: '#ffffff',
        border: '#c6d3e6',
        borderSoft: '#d9e3f2',
        text,
        muted: '#767676',
        dim: '#999999',
        field: assets,
        hover: secondary,
        accent,
        accentDim: 'rgba(133, 92, 214, .16)',
        blue: motion
    };
};

class VectoraEditor extends React.Component {
    constructor (props) {
        super(props);
        this.iframeRef = React.createRef();
        this.fontUrls = [];
        this.state = {
            status: 'loading',
            error: null,
            warnings: []
        };
        this.app = null;
        this.win = null;
        this.V = null;
        this.preservedMarkup = '';
        this.rotationCenterX = props.rotationCenterX;
        this.rotationCenterY = props.rotationCenterY;
        this.rotationCenterSet = false;
        this.exportTimer = null;
        this.overlayFrame = null;
        this.lastOverlayTick = 0;
        this.handleLoad = this.handleLoad.bind(this);
        this.handleStoreChange = this.handleStoreChange.bind(this);
        this.handleMessage = this.handleMessage.bind(this);
        this.handleConvertToBitmap = this.handleConvertToBitmap.bind(this);
    }
    componentDidMount () {
        window.addEventListener('message', this.handleMessage);
    }
    componentDidUpdate (prevProps) {
        if (prevProps.theme !== this.props.theme) this.applyTheme();
        if (prevProps.customFonts !== this.props.customFonts) this.injectFonts();
        if (prevProps.imageId !== this.props.imageId && this.app) this.loadCostume();
    }
    componentWillUnmount () {
        window.removeEventListener('message', this.handleMessage);
        clearTimeout(this.exportTimer);
        if (this.overlayFrame) cancelAnimationFrame(this.overlayFrame);
        if (this.unlistenStore) this.unlistenStore();
        this.fontUrls.forEach(url => {
            try {
                this.win.URL.revokeObjectURL(url);
            } catch (e) { /* iframe already gone */ }
        });
    }
    handleMessage (event) {
        if (!this.win || event.source !== this.win) return;
        if (event.data && event.data.type === 'vectora-ready') {
            this.configure();
        }
    }
    handleLoad () {
        const win = this.iframeRef.current && this.iframeRef.current.contentWindow;
        if (!win) return;
        this.win = win;
        this.V = win.V;
        this.app = win.vectora;
        if (!this.app || !this.V) {
            setTimeout(this.handleLoad, 50);
            return;
        }
        this.configure();
    }
    configure () {
        if (!this.app || this.configured) return;
        this.configured = true;
        this.app.scratchMode = true;
        this.applyTheme();
        this.injectFonts();
        this.installOverlay();
        this.localizeChrome();
        this.unlistenStore = this.app.store.addEventListener('change', this.handleStoreChange);
        this.loadCostume();
        this.setState({status: 'ready'});
    }
    applyTheme () {
        if (!this.win) return;
        const root = this.win.document.documentElement;
        const isDark = this.props.theme === 'dark';
        const p = getPalette(isDark);
        root.dataset.theme = isDark ? 'dark' : 'light';
        root.style.setProperty('--bg', p.bg);
        root.style.setProperty('--panel', p.panel);
        root.style.setProperty('--panel-alt', p.panelAlt);
        root.style.setProperty('--panel-raised', p.panelRaised);
        root.style.setProperty('--border', p.border);
        root.style.setProperty('--border-soft', p.borderSoft);
        root.style.setProperty('--text', p.text);
        root.style.setProperty('--muted', p.muted);
        root.style.setProperty('--dim', p.dim);
        root.style.setProperty('--field', p.field);
        root.style.setProperty('--hover', p.hover);
        root.style.setProperty('--accent', p.accent);
        root.style.setProperty('--accent-dim', p.accentDim);
        root.style.setProperty('--blue', p.blue);
        root.style.setProperty('--font', '"Helvetica Neue", Helvetica, Arial, sans-serif');
        try {
            root.style.setProperty('color-scheme', isDark ? 'dark' : 'light');
        } catch (e) { /* older browsers */ }
    }
    injectFonts () {
        if (!this.win) return;
        const doc = this.win.document;
        const old = doc.getElementById('scratch-fonts');
        if (old) old.remove();
        this.fontUrls.forEach(url => {
            try {
                this.win.URL.revokeObjectURL(url);
            } catch (e) { /* noop */ }
        });
        this.fontUrls = [];
        const fonts = this.props.customFonts || [];
        const faces = [];
        for (const font of fonts) {
            if (!font || !font.data || font.system) continue;
            try {
                const format = (font.format || 'woff2').toLowerCase();
                const type = format === 'ttf' ? 'font/ttf' :
                    format === 'otf' ? 'font/otf' : `font/${format}`;
                const blob = new this.win.Blob([font.data], {type});
                const url = this.win.URL.createObjectURL(blob);
                this.fontUrls.push(url);
                faces.push(`@font-face{font-family:"${font.name}";` +
                    `src:url("${url}") format("${format}");font-display:swap;}`);
            } catch (e) { /* skip a font that cannot be embedded */ }
        }
        if (!faces.length) return;
        const style = doc.createElement('style');
        style.id = 'scratch-fonts';
        style.textContent = faces.join('\n');
        doc.head.appendChild(style);
        this.app.invalidate();
    }
    localizeChrome () {
        const locale = String(this.props.intl.locale || '').toLowerCase();
        if (!locale.startsWith('zh')) return;
        const t = ZH_CHROME;
        const doc = this.win.document;
        for (const el of doc.querySelectorAll('.menu-trigger')) {
            if (t.menus[el.dataset.menu]) el.textContent = t.menus[el.dataset.menu];
        }
        for (const [id, label] of Object.entries(t.commands)) {
            const command = this.app.commands.get(id);
            if (command) command.label = label;
        }
        for (const [id, values] of Object.entries(t.tools)) {
            if (this.V.toolInfo[id]) this.V.toolInfo[id] = values;
        }
        this.app.buildTools();
        this.app.updateToolUI();
        const marker = doc.getElementById('scratch-rotation-center');
        if (marker && marker.querySelector('b')) marker.querySelector('b').textContent = '旋转中心';
        for (const label of doc.querySelectorAll('.inline-label')) {
            for (const [from, to] of Object.entries(t.labels)) {
                if (label.textContent.trim().startsWith(from)) {
                    label.childNodes[0].nodeValue = label.childNodes[0].nodeValue.replace(from, to);
                }
            }
        }
        const hint = doc.getElementById('canvas-hint');
        if (hint) hint.innerHTML = t.misc.hint;
        const layerSearch = doc.getElementById('layer-search');
        if (layerSearch) {
            layerSearch.placeholder = t.misc.layerSearch;
            layerSearch.setAttribute('aria-label', t.misc.layerSearch);
        }
        const zoom = doc.getElementById('zoom-select');
        if (zoom) zoom.setAttribute('aria-label', t.misc.zoom);
        const board = doc.getElementById('board-select');
        if (board) board.setAttribute('aria-label', t.misc.board);
        for (const [cmd, label] of Object.entries(t.misc.selectionButtons)) {
            const button = doc.querySelector(`#selection-toolbar [data-cmd="${cmd}"]`);
            if (button) button.title = label;
        }
        if (!this.frameLocalized) {
            this.frameLocalized = true;
            const baseFrame = this.app.frame.bind(this.app);
            this.app.frame = () => {
                baseFrame();
                const count = doc.getElementById('selection-count');
                if (count) count.textContent = t.misc.objects(this.app.store.selection.size);
            };
        }
    }
    installOverlay () {
        const doc = this.win.document;
        if (doc.getElementById('scratch-artboard-frame')) return;
        const style = doc.createElement('style');
        style.textContent = `
            #scratch-artboard-frame { position:absolute; z-index:2; pointer-events:none;
                border:1px solid var(--accent); opacity:.72; }
            #scratch-rotation-center { position:absolute; z-index:4; width:18px; height:18px;
                margin:-9px 0 0 -9px; pointer-events:none; }
            #scratch-rotation-center::before, #scratch-rotation-center::after {
                content:''; position:absolute; background:var(--accent); }
            #scratch-rotation-center::before { left:8px; top:2px; width:2px; height:14px; }
            #scratch-rotation-center::after { left:2px; top:8px; width:14px; height:2px; }
            #scratch-rotation-center b { position:absolute; left:22px; top:-2px;
                color:var(--accent); font:600 9px/1 var(--font); white-space:nowrap;
                text-shadow:0 0 3px var(--panel); }
        `;
        doc.head.appendChild(style);
        const frame = doc.createElement('div');
        frame.id = 'scratch-artboard-frame';
        const marker = doc.createElement('div');
        marker.id = 'scratch-rotation-center';
        marker.title = 'Rotation center';
        marker.innerHTML = `<b>${this.props.intl.formatMessage(messages.rotationCenter)}</b>`;
        this.app.dom.stage.appendChild(frame);
        this.app.dom.stage.appendChild(marker);
        this.frameEl = frame;
        this.markerEl = marker;
        this.startOverlayLoop();
    }
    startOverlayLoop () {
        const tick = now => {
            this.overlayFrame = this.win.requestAnimationFrame(tick);
            if (now - this.lastOverlayTick < 33) return;
            this.lastOverlayTick = now;
            this.positionOverlay();
        };
        this.overlayFrame = this.win.requestAnimationFrame(tick);
    }
    positionOverlay () {
        if (!this.app || !this.frameEl) return;
        const cam = this.app.camera;
        const board = this.app.store.doc.artboards[0];
        if (!board) return;
        const p = cam.screen({x: board.x, y: board.y});
        this.frameEl.style.left = `${Math.round(p.x)}px`;
        this.frameEl.style.top = `${Math.round(p.y)}px`;
        this.frameEl.style.width = `${Math.round(board.w * cam.zoom)}px`;
        this.frameEl.style.height = `${Math.round(board.h * cam.zoom)}px`;
        if (Number.isFinite(this.rotationCenterX) && Number.isFinite(this.rotationCenterY)) {
            const c = cam.screen({x: this.rotationCenterX, y: this.rotationCenterY});
            this.markerEl.style.left = `${Math.round(c.x)}px`;
            this.markerEl.style.top = `${Math.round(c.y)}px`;
            this.markerEl.style.display = '';
        } else {
            this.markerEl.style.display = 'none';
        }
    }
    prepareSvg (svgText) {
        this.preservedMarkup = '';
        if (!this.win.DOMParser) return svgText;
        try {
            const xml = new this.win.DOMParser().parseFromString(svgText, 'image/svg+xml');
            if (xml.querySelector('parsererror')) return svgText;
            const root = xml.documentElement;
            if (!root || root.localName !== 'svg') return svgText;
            const preserved = [];
            const preservedIds = new Set();
            const defs = [];
            for (const node of [...root.querySelectorAll('defs')]) {
                defs.push(node.outerHTML);
                if (node.parentNode) node.parentNode.removeChild(node);
            }
            for (const el of [...root.querySelectorAll(PRESERVE_TAGS)]) {
                if (el.closest('defs') || el.closest('symbol')) continue;
                const nested = [...root.querySelectorAll(PRESERVE_TAGS)]
                    .some(other => other !== el && other.contains(el));
                if (nested) continue;
                const copy = el.cloneNode(true);
                if (el.parentNode) el.parentNode.removeChild(el);
                preserved.push(copy.outerHTML);
            }
            const blockedSelector = '[filter], [mask], [clip-path], ' +
                '[style*="filter"], [style*="mask"], [style*="clip-path"]';
            const blocked = [...root.querySelectorAll(blockedSelector)];
            for (const el of blocked) {
                if (el === root || el.closest('defs') || el.closest('symbol')) continue;
                if ([...blocked].some(other => other !== el && other.contains(el))) continue;
                const id = el.getAttribute('id');
                if (id && preservedIds.has(id)) continue;
                const copy = el.cloneNode(true);
                const parent = el.parentNode;
                if (parent) parent.removeChild(el);
                preserved.push(copy.outerHTML);
                if (id) preservedIds.add(id);
            }
            for (const el of [...root.querySelectorAll('style')]) {
                defs.push(el.outerHTML);
                if (el.parentNode) el.parentNode.removeChild(el);
            }
            const serialized = new this.win.XMLSerializer().serializeToString(root);
            this.preservedMarkup = defs.join('') + preserved.join('');
            return serialized;
        } catch (e) {
            return svgText;
        }
    }
    loadCostume () {
        if (!this.app || !this.V) return;
        const {image, name} = this.props;
        if (!image) {
            this.setState({status: 'empty'});
            return;
        }
        this.suppressExport = true;
        try {
            const prepared = this.prepareSvg(image);
            const imported = this.V.importSVG(prepared, name || 'Scratch costume');
            const doc = imported.doc;
            const sourceBoard = doc.artboards[0];
            sourceBoard.x = 0;
            sourceBoard.y = 0;
            sourceBoard.background = 'rgba(0,0,0,0)';
            sourceBoard.name = name || 'Costume';
            doc.name = name || 'Scratch costume';
            doc.artboards = [sourceBoard];
            doc.layers = doc.layers.length ? doc.layers : [{
                id: 'artwork', name: 'Layer 1', color: '#7BA9FA', visible: true, locked: false
            }];
            this.app.loadDocument(doc, false);
            this.app.store.history.clear();
            this.app.editor.setTool('select');
            this.app.editor.fitBoard();
            this.rotationCenterX = Number.isFinite(this.props.rotationCenterX) ?
                this.props.rotationCenterX : sourceBoard.w / 2;
            this.rotationCenterY = Number.isFinite(this.props.rotationCenterY) ?
                this.props.rotationCenterY : sourceBoard.h / 2;
            this.rotationCenterSet = true;
            this.positionOverlay();
            this.setState({status: 'ready', warnings: imported.warnings || []});
        } catch (e) {
            this.setState({status: 'error', error: e.message || String(e)});
        } finally {
            setTimeout(() => {
                this.suppressExport = false;
            }, 120);
        }
    }
    handleStoreChange (event) {
        if (!event.detail || this.suppressExport) return;
        if (event.detail.kind === 'commit' || event.detail.kind === 'history') {
            clearTimeout(this.exportTimer);
            this.exportTimer = setTimeout(() => this.exportNow(), 180);
        }
        if (event.detail.kind === 'commit') this.positionOverlay();
    }
    exportNow () {
        if (!this.app || !this.V || this.suppressExport) return;
        try {
            const doc = this.app.store.doc;
            const board = doc.artboards[0];
            if (!board) return;
            let svg = this.V.svgExport(doc, board, null, false, {
                transparent: true,
                width: board.w,
                height: board.h,
                viewBox: [0, 0, board.w, board.h]
            });
            if (this.preservedMarkup) {
                const close = svg.lastIndexOf('</svg>');
                if (close !== -1) {
                    svg = `${svg.slice(0, close)}${this.preservedMarkup}${svg.slice(close)}`;
                }
            }
            if (this.props.fontInlineFn) svg = this.props.fontInlineFn(svg);
            this.props.onUpdateImage(
                true,
                svg,
                this.rotationCenterX,
                this.rotationCenterY
            );
        } catch (e) {
            this.setState({status: 'error', error: e.message || String(e)});
        }
    }
    async handleConvertToBitmap () {
        if (!this.app || !this.V || this.converting) return;
        this.converting = true;
        try {
            if (this.app.editor.pen) this.app.editor.finishPen();
            if (this.app.editor.textNode) this.app.editor.finishText();
            const board = this.app.store.doc.artboards[0];
            if (!board) return;
            const scale = 2;
            const blob = await this.app.renderer.exportPNG(
                {x: board.x, y: board.y, w: board.w, h: board.h}, scale, true);
            if (!blob) throw new Error('PNG encode failed');
            const bitmap = await this.win.createImageBitmap(blob);
            const canvas = document.createElement('canvas');
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0);
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
            this.props.onUpdateImage(
                false,
                data,
                this.rotationCenterX * scale,
                this.rotationCenterY * scale
            );
        } catch (e) {
            this.setState({status: 'error', error: e.message || String(e)});
        } finally {
            this.converting = false;
        }
    }
    render () {
        const {status, error, warnings} = this.state;
        const toBitmap = this.props.intl.formatMessage({
            id: 'paint.paintEditor.bitmap',
            defaultMessage: 'Convert to Bitmap'
        });
        return (
            <div className={styles.editor}>
                <iframe
                    ref={this.iframeRef}
                    className={styles.frame}
                    src={VECTORA_PATH}
                    title={this.props.intl.formatMessage(messages.frameTitle)}
                    onLoad={this.handleLoad}
                    allow="clipboard-read; clipboard-write"
                />
                {status === 'loading' ? (
                    <div className={styles.overlay}>
                        <span className={styles.spinner} />
                        <div>{this.props.intl.formatMessage(messages.loading)}</div>
                    </div>
                ) : null}
                {status === 'error' ? (
                    <div className={styles.overlayError}>
                        <strong>{this.props.intl.formatMessage(messages.errorTitle)}</strong>
                        <span>{error}</span>
                    </div>
                ) : null}
                {status === 'ready' && warnings.length ? (
                    <div
                        className={styles.warning}
                        title={warnings.join('\n')}
                    >
                        {this.props.intl.formatMessage(messages.importNotes, {count: warnings.length})}
                    </div>
                ) : null}
                {status === 'ready' ? (
                    <button
                        className={styles.convert}
                        title={toBitmap}
                        type="button"
                        onClick={this.handleConvertToBitmap}
                    >
                        {toBitmap}
                    </button>
                ) : null}
            </div>
        );
    }
}

VectoraEditor.propTypes = {
    customFonts: PropTypes.array,
    fontInlineFn: PropTypes.func,
    image: PropTypes.string.isRequired,
    imageId: PropTypes.string,
    intl: intlShape.isRequired,
    name: PropTypes.string,
    onUpdateImage: PropTypes.func.isRequired,
    rotationCenterX: PropTypes.number,
    rotationCenterY: PropTypes.number,
    theme: PropTypes.oneOf(['light', 'dark'])
};

VectoraEditor.defaultProps = {
    theme: 'light'
};

export default injectIntl(VectoraEditor);
