const SERVER_URL = 'http://localhost:42000/validate';

function DmnCheckJsExtension(eventBus, drd, elementRegistry, moddle, overlays, canvas) {

    const messages = document.createElement("div");
    messages.classList.add('message-box');
    messages.style.display = "none";
    messages.title = "Click to dismiss until the next validation";
    messages.addEventListener('click', () => messages.style.display = "none");
    canvas.getContainer().parentNode.appendChild(messages);

    // Only the response to the latest request is shown, older ones may arrive later and would be outdated
    let latestRequest = 0;
    let timer;

    // A single edit fires several change events and a new diagram is imported twice, so wait until things settle
    eventBus.on(['import.done', 'elements.changed'], function() {
        clearTimeout(timer);
        timer = setTimeout(validate, 300);
    });

    function validate() {
        const request = ++latestRequest;
        moddle.toXML(drd._definitions, {}).then((result) => {
            log("Start validation.");

            return fetch(SERVER_URL, {
                method: "POST",
                body: result.xml
            });
        }).then(res => {
            if (!res.ok) {
                throw new Error("HTTP " + res.status);
            }
            return res.json();
        }).then(results => {
            log("Validation finished:", results);
            if (request === latestRequest) {
                showResults(results.items);
            }
        }).catch(error => {
            log("Validation failed:", error);
            if (request !== latestRequest) {
                return;
            }
            showResults([{ message: "dmn-check validation via " + SERVER_URL + " failed (" + error.message + ")" }]);
        });
    }

    function showResults(items) {
        const badgeCount = {};

        // Results of the previous validation are outdated
        overlays.remove({ type: 'dmn-check' });
        messages.replaceChildren();

        items.forEach(result => {
            // Server and connection errors come without a severity
            const severity = (result.severity || 'ERROR').toLowerCase();
            const shape = elementRegistry.get(result.drgElementId);

            if (typeof shape !== "undefined") {
                // Build via DOM: messages contain text from the DMN file and must not be parsed as HTML
                const badge = document.createElement('div');
                badge.title = result.message;
                badge.className = 'badge badge-' + severity;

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
                const message = document.createElement('div');
                message.className = 'message-' + severity;
                message.textContent = result.message;
                messages.appendChild(message);
            }
        });

        messages.style.display = messages.hasChildNodes() ? "block" : "none";
    }
}



function log(...args) {
    console.log('[DmnCheckJsExtension]', ...args);
}

DmnCheckJsExtension.$inject = ['eventBus', 'drd', 'elementRegistry', 'moddle', 'overlays', 'canvas'];

module.exports = DmnCheckJsExtension;
