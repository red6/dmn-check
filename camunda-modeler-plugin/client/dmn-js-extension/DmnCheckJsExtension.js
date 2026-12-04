import { createMessageBox, createValidation, severityOf } from './validation';

function DmnCheckJsExtension(eventBus, drd, elementRegistry, moddle, overlays, canvas) {

    const showMessages = createMessageBox(canvas.getContainer().parentNode);
    const scheduleValidation = createValidation(moddle, () => drd._definitions, showResults);

    eventBus.on(['import.done', 'elements.changed'], scheduleValidation);

    function showResults(items) {
        const badgeCount = {};
        const unmapped = [];

        // Results of the previous validation are outdated
        overlays.remove({ type: 'dmn-check' });

        items.forEach(result => {
            const shape = elementRegistry.get(result.drgElementId);

            if (typeof shape !== "undefined") {
                // Build via DOM: messages contain text from the DMN file and must not be parsed as HTML
                const badge = document.createElement('div');
                badge.title = result.message;
                badge.className = 'badge badge-' + severityOf(result);

                const index = badgeCount[result.drgElementId] || 0;
                overlays.add(shape, 'dmn-check', {
                    position: {
                        bottom: 0,
                        left: 21 * index
                    },
                    html: badge
                });

                badgeCount[result.drgElementId] = index + 1;
            } else {
                unmapped.push(result);
            }
        });

        showMessages(unmapped);
    }
}

DmnCheckJsExtension.$inject = ['eventBus', 'drd', 'elementRegistry', 'moddle', 'overlays', 'canvas'];

export default DmnCheckJsExtension;
