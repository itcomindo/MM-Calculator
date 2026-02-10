"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = require("vscode");
const CalculatorPanel_1 = require("./CalculatorPanel");
function activate(context) {
    // Register Command
    context.subscriptions.push(vscode.commands.registerCommand('mm-calc.open', () => {
        CalculatorPanel_1.CalculatorPanel.createOrShow(context.extensionUri);
    }));
    // Listen to configuration changes (Settings.json)
    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('mmCalculator.customDevices')) {
            if (CalculatorPanel_1.CalculatorPanel.currentPanel) {
                CalculatorPanel_1.CalculatorPanel.currentPanel.updateSettings();
            }
        }
    }));
}
exports.activate = activate;
function deactivate() { }
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map