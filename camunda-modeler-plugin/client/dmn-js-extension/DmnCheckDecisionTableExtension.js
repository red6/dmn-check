import { createMessageBox, createValidation, describe, reportProblems, severityOf } from './validation';

let tableCount = 0;

function DmnCheckDecisionTableExtension(eventBus, sheet, moddle, renderer, editorActions) {

    const container = renderer.getContainer();
    // Highlighting is done with CSS, as the table re-renders its cells. The rules are scoped to this table, because
    // several open DMN files may use the same ids.
    const scope = '[data-dmn-check="' + (++tableCount) + '"]';
    container.dataset.dmnCheck = tableCount;
    const highlighting = document.createElement('style');

    const showMessages = createMessageBox(container);
    // The table has no root while it is cleared to show another decision
    const scheduleValidation = createValidation(
        eventBus, moddle, () => sheet.getRoot() && getDecision().$parent, showResults);

    // Results per rule and column id
    let findings = {};

    eventBus.on(['import.render.complete', 'elements.changed'], scheduleValidation);

    // The Camunda Modeler fails on clicks on reports in the Problems panel without this action. Elements can only be
    // selected in the DRD.
    editorActions.register('showLintError', () => {});

    container.addEventListener('mouseover', event => {
        const ruleIndex = event.target.closest('td.rule-index[data-row-id]');
        if (ruleIndex) {
            const results = findings[ruleIndex.dataset.rowId];
            ruleIndex.title = results ? results.map(describe).join('\n') : '';
        }
    });

    function getDecision() {
        return sheet.getRoot().businessObject.$parent;
    }

    function showResults(items) {
        const root = sheet.getRoot();
        if (!root) {
            return;
        }
        const elementIds = root.rows.concat(root.cols).map(element => element.id);
        const messages = [];
        findings = {};

        items.forEach(result => {
            if (elementIds.includes(result.id)) {
                (findings[result.id] = findings[result.id] || []).push(result);
                if (root.cols.some(col => col.id === result.id)) {
                    // Column headers have their own tooltips, so messages for them are listed in the box as well
                    messages.push(result);
                }
            } else if (!result.id || result.drgElementId === getDecision().id) {
                // Results without an id are server and connection errors. Results of other decisions are shown in the DRD.
                messages.push(result);
            }
        });

        if (!highlighting.isConnected) {
            container.appendChild(highlighting);
        }
        highlighting.textContent = Object.keys(findings).map(id => {
            const color = findings[id].some(result => severityOf(result) === 'error') ? 'red' : 'orange';
            return scope + ' td.rule-index[data-row-id="' + CSS.escape(id) + '"] { background: ' + color + '; color: white; }\n'
                + scope + ' th[data-col-id="' + CSS.escape(id) + '"] { box-shadow: inset 0 0 0 3px ' + color + '; }';
        }).join('\n');

        // The Problems panel lists all results, so the message box is only needed if the panel is not available
        showMessages(reportProblems(container, getDecision().$parent, items) ? [] : messages);
    }
}

DmnCheckDecisionTableExtension.$inject = ['eventBus', 'sheet', 'moddle', 'renderer', 'editorActions'];

export default DmnCheckDecisionTableExtension;
