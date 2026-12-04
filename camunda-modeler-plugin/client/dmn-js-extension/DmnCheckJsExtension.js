import { createMessageBox, createValidation, describe, reportProblems, severityOf } from './validation';

function DmnCheckJsExtension(eventBus, elementRegistry, moddle, overlays, canvas, editorActions, selection) {

    const showMessages = createMessageBox(canvas.getContainer().parentNode);
    const scheduleValidation = createValidation(eventBus, moddle, getDefinitions, showResults);

    eventBus.on(['import.done', 'elements.changed'], scheduleValidation);

    // Triggered by the Camunda Modeler when a report in the Problems panel is clicked
    editorActions.register('showLintError', report => {
        const shape = elementRegistry.get(report.id);
        if (shape) {
            selection.select(shape);
            canvas.scrollToElement(shape);
        }
    });

    function showResults(items) {
        const resultsPerElement = {};
        const unmapped = [];

        // Results of the previous validation are outdated
        overlays.remove({ type: 'dmn-check' });

        items.forEach(result => {
            if (typeof elementRegistry.get(result.drgElementId) !== "undefined") {
                (resultsPerElement[result.drgElementId] = resultsPerElement[result.drgElementId] || []).push(result);
            } else {
                unmapped.push(result);
            }
        });

        Object.entries(resultsPerElement).forEach(([elementId, results]) => {
            // Build via DOM: messages contain text from the DMN file and must not be parsed as HTML
            const badge = document.createElement('div');
            badge.title = results.map(describe).join('\n');
            badge.setAttribute('role', 'img');
            badge.setAttribute('aria-label', badge.title);
            badge.className = 'badge badge-' + (results.some(result => severityOf(result) === 'error') ? 'error' : 'warning');
            if (results.length > 1) {
                badge.dataset.count = results.length;
            }

            overlays.add(elementRegistry.get(elementId), 'dmn-check', {
                position: {
                    bottom: 0,
                    left: 0
                },
                html: badge
            });
        });

        // The Problems panel lists all results, so the message box is only needed if the panel is not available
        showMessages(reportProblems(canvas.getContainer(), getDefinitions(), items) ? [] : unmapped);
    }

    // The diagram is imported with the definitions as its root, there is no public API of the DRD viewer for them
    function getDefinitions() {
        return canvas.getRootElement().businessObject;
    }
}

DmnCheckJsExtension.$inject = [
    'eventBus', 'elementRegistry', 'moddle', 'overlays', 'canvas', 'editorActions', 'selection'
];

export default DmnCheckJsExtension;
