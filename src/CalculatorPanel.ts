import * as vscode from 'vscode';

interface Device {
    name: string;
    width: number;
    isCustom?: boolean;
}

export class CalculatorPanel {
    public static currentPanel: CalculatorPanel | undefined;
    public static readonly viewType = 'mmCalculator';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];

    private readonly _defaultDevices: Device[] = [
        { name: 'Mobile Small (320px)', width: 320 },
        { name: 'Mobile Medium (375px)', width: 375 },
        { name: 'Mobile Large (414px)', width: 414 },
        { name: 'Tablet Portrait (768px)', width: 768 },
        { name: 'Tablet Landscape (1024px)', width: 1024 },
        { name: 'Laptop (1280px)', width: 1280 },
        { name: 'Desktop (1440px)', width: 1440 },
        { name: 'Wide Screen (1920px)', width: 1920 },
    ];

    public static createOrShow(extensionUri: vscode.Uri) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        if (CalculatorPanel.currentPanel) {
            CalculatorPanel.currentPanel._panel.reveal(column);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            CalculatorPanel.viewType,
            'MM Calculator',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri],
                retainContextWhenHidden: true
            }
        );

        CalculatorPanel.currentPanel = new CalculatorPanel(panel, extensionUri);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._panel.webview.html = this._getHtmlForWebview();
        this.updateSettings();

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        this._panel.webview.onDidReceiveMessage(message => {
            switch (message.command) {
                case 'copy':
                    vscode.env.clipboard.writeText(message.text);
                    vscode.window.showInformationMessage(`CSS Copied!`);
                    return;
            }
        }, null, this._disposables);
    }

    public updateSettings() {
        const config = vscode.workspace.getConfiguration('mmCalculator');
        const customDevices = config.get<Device[]>('customDevices') || [];

        this._panel.webview.postMessage({
            command: 'updateDevices',
            defaults: this._defaultDevices,
            customs: customDevices
        });
    }

    public dispose() {
        CalculatorPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) x.dispose();
        }
    }

    private _getHtmlForWebview() {
        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>MM Calculator</title>
                <style>
                    :root {
                        --bg-color: var(--vscode-editor-background);
                        --fg-color: var(--vscode-editor-foreground);
                        --input-bg: var(--vscode-input-background);
                        --input-border: var(--vscode-input-border);
                        --focus: var(--vscode-focusBorder);
                        --btn-bg: var(--vscode-button-background);
                        --btn-fg: var(--vscode-button-foreground);
                        
                        /* Frame Colors */
                        --frame-color: #1a1a1a;
                        --frame-border: #444;
                        --screen-bg: #ffffff; /* Preview content always light for clarity, or variable */
                        --screen-fg: #333;
                    }

                    body {
                        margin: 0; padding: 0; height: 100vh;
                        background-color: var(--bg-color); color: var(--fg-color);
                        font-family: var(--vscode-font-family);
                        overflow: hidden; /* Handle scroll inside panels */
                    }

                    /* LAYOUT 2 KOLOM */
                    .main-layout {
                        display: flex; height: 100%;
                    }
                    .left-panel {
                        width: 320px;
                        padding: 20px;
                        border-right: 1px solid var(--vscode-panel-border);
                        overflow-y: auto;
                        flex-shrink: 0;
                        display: flex; flex-direction: column; gap: 20px;
                    }
                    .right-panel {
                        flex: 1;
                        background-color: #2b2b2b; /* Dark background for presentation */
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        overflow: hidden;
                        position: relative;
                        padding: 40px;
                    }

                    /* INPUTS & CONTROLS */
                    h2 { margin: 0 0 10px 0; font-size: 18px; border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 10px; }
                    .control-group { display: flex; flex-direction: column; gap: 6px; }
                    label { font-size: 12px; font-weight: 600; opacity: 0.9; }
                    
                    select, input {
                        background: var(--input-bg); color: var(--fg-color);
                        border: 1px solid var(--input-border);
                        padding: 8px; font-family: inherit; font-size: 13px; border-radius: 4px;
                        outline: none;
                    }
                    select:focus, input:focus { border-color: var(--focus); }

                    .result-card {
                        background: var(--vscode-sideBar-background);
                        padding: 15px; border-radius: 6px;
                        border: 1px solid var(--vscode-panel-border);
                        text-align: center;
                    }
                    .result-value { font-size: 28px; font-weight: bold; color: var(--vscode-textLink-foreground); display: block; margin: 10px 0; }
                    
                    .code-preview {
                        background: rgba(0,0,0,0.3); padding: 8px;
                        font-family: monospace; font-size: 11px; color: #ce9178;
                        border-radius: 4px; text-align: left; word-break: break-all;
                        margin-bottom: 10px; border: 1px solid var(--input-border);
                    }

                    button {
                        background: var(--btn-bg); color: var(--btn-fg); border: none;
                        padding: 10px; cursor: pointer; border-radius: 4px; width: 100%; font-weight: 600;
                    }
                    button:hover { opacity: 0.9; }

                    /* DEVICE FRAME SIMULATOR */
                    .device-frame {
                        background-color: var(--frame-color);
                        border: 4px solid var(--frame-border);
                        border-radius: 30px; /* Rounder for mobile look */
                        box-shadow: 0 20px 50px rgba(0,0,0,0.5);
                        position: relative;
                        transition: width 0.3s ease, height 0.3s ease, transform 0.3s ease;
                        /* Transform origin center for scaling */
                        transform-origin: center center;
                    }

                    /* The Screen */
                    .device-screen {
                        background-color: #f0f2f5; /* Light bg for realistic website look */
                        color: #333;
                        width: 100%; height: 100%;
                        overflow-y: auto; /* Scrollable content */
                        overflow-x: hidden;
                        border-radius: 24px; /* Slightly less than frame */
                        position: relative;
                    }
                    
                    /* Fake Header / Notch Area */
                    .device-header {
                        height: 50px; background: white;
                        border-bottom: 1px solid #ddd;
                        display: flex; align-items: center; justify-content: space-between;
                        padding: 0 20px; font-weight: bold; font-size: 14px;
                        position: sticky; top: 0; z-index: 10;
                    }
                    .burger-menu { width: 20px; height: 14px; display: flex; flex-direction: column; justify-content: space-between; }
                    .burger-bar { height: 2px; background: #333; width: 100%; }

                    /* GRID CONTENT */
                    .preview-container {
                        padding: 0; /* Padding will be set by JS based on input */
                        box-sizing: border-box;
                    }
                    .grid-layout {
                        display: grid;
                        /* Gap will be set by JS */
                        /* Columns set by JS */
                    }

                    /* THE CARD */
                    .card {
                        background: white;
                        border-radius: 8px;
                        overflow: hidden;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                        display: flex; flex-direction: column;
                        transition: transform 0.2s;
                    }
                    .card:hover { transform: translateY(-2px); }
                    .card-img {
                        background: #ddd; height: 120px; width: 100%;
                        display: flex; align-items: center; justify-content: center;
                        color: #999; font-size: 20px;
                    }
                    .card-body { padding: 12px; }
                    .card-title { height: 14px; background: #333; width: 70%; margin-bottom: 8px; border-radius: 2px; }
                    .card-txt { height: 10px; background: #ccc; width: 100%; margin-bottom: 4px; border-radius: 2px; }
                    .card-btn { margin-top: 10px; height: 30px; border: 1px solid #007acc; color: #007acc; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; }

                    /* Scale Info Overlay */
                    .scale-info {
                        position: absolute; bottom: 10px; right: 10px;
                        background: rgba(0,0,0,0.6); color: white;
                        padding: 4px 8px; border-radius: 4px; font-size: 10px;
                        pointer-events: none;
                    }

                </style>
            </head>
            <body>
                <div class="main-layout">
                    <!-- LEFT: CONTROLS -->
                    <div class="left-panel">
                        <h2>MM Calculator v1.0.1</h2>

                        <div class="control-group">
                            <label>Device Viewport</label>
                            <select id="deviceSelect"></select>
                        </div>

                        <div class="control-group">
                            <label>Total Cards (Preview)</label>
                            <input type="range" id="totalCardsRange" min="2" max="20" value="6">
                            <div style="display:flex; justify-content:space-between; font-size:11px; opacity:0.7;">
                                <span>2</span><span id="totalCardsVal">6</span><span>20</span>
                            </div>
                        </div>

                        <div class="control-group">
                            <label>Columns</label>
                            <input type="number" id="columns" value="2" min="1">
                        </div>

                        <div class="control-group">
                            <label>Gap (px)</label>
                            <input type="number" id="gap" value="16" min="0">
                        </div>

                        <div class="control-group">
                            <label>Container Padding (px)</label>
                            <input type="number" id="padding" value="32" min="0" placeholder="Total (Left + Right)">
                        </div>

                        <div class="result-card">
                            <span style="font-size:11px; opacity:0.8">Calculated Card Width</span>
                            <span id="result" class="result-value">0px</span>
                            <div id="cssCode" class="code-preview">...</div>
                            <button id="btnCopy">Copy CSS</button>
                        </div>
                    </div>

                    <!-- RIGHT: PREVIEW FRAME -->
                    <div class="right-panel" id="rightPanel">
                        <div class="device-frame" id="deviceFrame">
                            <div class="device-screen">
                                <!-- Mockup Header -->
                                <div class="device-header">
                                    <span>Alpha Filter</span>
                                    <div class="burger-menu">
                                        <div class="burger-bar"></div>
                                        <div class="burger-bar"></div>
                                        <div class="burger-bar"></div>
                                    </div>
                                </div>
                                <!-- Content -->
                                <div class="preview-container" id="previewContainer">
                                    <div class="grid-layout" id="gridLayout">
                                        <!-- Cards injected here -->
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="scale-info" id="scaleInfo">Zoom: 100%</div>
                    </div>
                </div>

                <script>
                    const vscode = acquireVsCodeApi();
                    
                    // Controls
                    const deviceSelect = document.getElementById('deviceSelect');
                    const totalCardsRange = document.getElementById('totalCardsRange');
                    const totalCardsVal = document.getElementById('totalCardsVal');
                    const colInput = document.getElementById('columns');
                    const gapInput = document.getElementById('gap');
                    const padInput = document.getElementById('padding');
                    
                    // Result
                    const resultEl = document.getElementById('result');
                    const codeEl = document.getElementById('cssCode');
                    const btnCopy = document.getElementById('btnCopy');

                    // Preview Elements
                    const rightPanel = document.getElementById('rightPanel');
                    const deviceFrame = document.getElementById('deviceFrame');
                    const previewContainer = document.getElementById('previewContainer');
                    const gridLayout = document.getElementById('gridLayout');
                    const scaleInfo = document.getElementById('scaleInfo');

                    let currentDevices = [];

                    // --- INITIALIZATION ---
                    window.addEventListener('message', event => {
                        const message = event.data;
                        if (message.command === 'updateDevices') {
                            renderDevices(message.defaults, message.customs);
                            calculate();
                        }
                    });

                    // Resize Observer to handle scaling when panel size changes
                    new ResizeObserver(calculate).observe(rightPanel);

                    function renderDevices(defaults, customs) {
                        const selectedValue = deviceSelect.value;
                        deviceSelect.innerHTML = '';

                        const grpDef = document.createElement('optgroup');
                        grpDef.label = "Standard Devices";
                        defaults.forEach(d => {
                            const opt = document.createElement('option');
                            opt.value = d.width;
                            opt.text = d.name;
                            grpDef.appendChild(opt);
                        });
                        deviceSelect.appendChild(grpDef);

                        if (customs && customs.length > 0) {
                            const grpCust = document.createElement('optgroup');
                            grpCust.label = "Custom";
                            customs.forEach(d => {
                                const opt = document.createElement('option');
                                opt.value = d.width;
                                opt.text = \`\${d.name} (\${d.width}px)\`;
                                grpCust.appendChild(opt);
                            });
                            deviceSelect.appendChild(grpCust);
                        }

                        deviceSelect.value = selectedValue || "375"; 
                    }

                    // --- CORE LOGIC ---
                    function calculate() {
                        const viewport = parseFloat(deviceSelect.value) || 375;
                        const cols = parseInt(colInput.value) || 1;
                        const gap = parseFloat(gapInput.value) || 0;
                        const padding = parseFloat(padInput.value) || 0;
                        const totalCards = parseInt(totalCardsRange.value) || 6;

                        if (cols < 1) return;

                        // 1. Calculate Width
                        const totalGap = gap * (cols - 1);
                        const availableSpace = viewport - padding - totalGap;
                        const cardWidth = availableSpace / cols;
                        const cleanWidth = parseFloat(cardWidth.toFixed(2));
                        
                        // 2. Update Result Text
                        resultEl.innerText = cleanWidth + 'px';
                        codeEl.innerText = \`grid-template-columns: repeat(auto-fit, minmax(\${cleanWidth}px, 1fr));\`;

                        // 3. Update Preview Frame Logic
                        updatePreviewFrame(viewport, padding, gap, cleanWidth, cols, totalCards);
                    }

                    function updatePreviewFrame(viewportWidth, padding, gap, cardWidth, cols, totalCards) {
                        // A. Set Frame Dimensions
                        // Standard mobile ratio roughly 16:9 or taller usually.
                        // We set a fixed height for visual look, scroll handles overflow.
                        const frameHeight = 650; 
                        
                        deviceFrame.style.width = viewportWidth + 'px';
                        deviceFrame.style.height = frameHeight + 'px';

                        // B. Handle Desktop Scaling (Zoom Fit)
                        // If viewport > available panel width, scale it down
                        const panelWidth = rightPanel.clientWidth;
                        const panelHeight = rightPanel.clientHeight;
                        
                        // Add some margin for the bezel
                        const requiredWidth = viewportWidth + 60; 
                        const requiredHeight = frameHeight + 60;
                        
                        let scale = 1;
                        
                        // Calculate scale needed to fit width OR height
                        const scaleW = panelWidth / requiredWidth;
                        const scaleH = panelHeight / requiredHeight;

                        // Use the smaller scale to ensure it fits entirely
                        if (scaleW < 1 || scaleH < 1) {
                            scale = Math.min(scaleW, scaleH) * 0.9; // 0.9 for extra breathing room
                        }
                        
                        deviceFrame.style.transform = \`scale(\${scale})\`;
                        scaleInfo.innerText = \`Zoom: \${Math.round(scale * 100)}%\`;

                        // C. Update Container Padding inside screen
                        // Padding di sini dibagi 2 untuk kiri kanan (asumsi simetris)
                        const sidePad = padding / 2;
                        previewContainer.style.padding = \`20px \${sidePad}px\`;

                        // D. Update Grid Layout CSS
                        gridLayout.style.gap = gap + 'px';
                        gridLayout.style.gridTemplateColumns = \`repeat(\${cols}, 1fr)\`; // Use 1fr for preview because container is fixed width

                        // E. Render Cards
                        renderCards(totalCards);
                    }

                    function renderCards(count) {
                        gridLayout.innerHTML = '';
                        for(let i=0; i<count; i++) {
                            const card = document.createElement('div');
                            card.className = 'card';
                            card.innerHTML = \`
                                <div class="card-img">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                </div>
                                <div class="card-body">
                                    <div class="card-title"></div>
                                    <div class="card-txt"></div>
                                    <div class="card-txt" style="width: 60%"></div>
                                    <div class="card-btn">Lihat Produk</div>
                                </div>
                            \`;
                            gridLayout.appendChild(card);
                        }
                    }

                    // --- LISTENERS ---
                    deviceSelect.addEventListener('change', calculate);
                    colInput.addEventListener('input', calculate);
                    gapInput.addEventListener('input', calculate);
                    padInput.addEventListener('input', calculate);
                    
                    totalCardsRange.addEventListener('input', (e) => {
                        totalCardsVal.innerText = e.target.value;
                        calculate();
                    });

                    btnCopy.addEventListener('click', () => {
                        vscode.postMessage({ command: 'copy', text: codeEl.innerText });
                    });

                </script>
            </body>
            </html>`;
    }
}
