const SERVER_URL = 'http://localhost:42000/validate';

/**
 * Returns a function that validates the DMN file on the dmn-check server and passes the found items to onResults.
 */
export function createValidation(moddle, getDefinitions, onResults) {

    // Only the response to the latest request is shown, older ones may arrive later and would be outdated
    let latestRequest = 0;
    let timer;

    function validate() {
        const definitions = getDefinitions();
        if (!definitions) {
            return;
        }
        const request = ++latestRequest;
        moddle.toXML(definitions, {}).then((result) => {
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
                onResults(results.items);
            }
        }).catch(error => {
            log("Validation failed:", error);
            if (request === latestRequest) {
                onResults([{ message: "dmn-check validation via " + SERVER_URL + " failed (" + error.message + ")" }]);
            }
        });
    }

    // A single edit fires several change events and a new diagram is imported twice, so wait until things settle
    return function scheduleValidation() {
        clearTimeout(timer);
        timer = setTimeout(validate, 300);
    };
}

// Server and connection errors come without a severity
export function severityOf(result) {
    return (result.severity || 'ERROR').toLowerCase();
}

/**
 * Adds a box for messages that cannot be shown on an element and returns a function to replace its messages.
 */
export function createMessageBox(parent) {
    const messages = document.createElement("div");
    messages.classList.add('message-box');
    messages.style.display = "none";
    messages.title = "Click to dismiss until the next validation";
    messages.addEventListener('click', () => messages.style.display = "none");

    return function showMessages(items) {
        // The decision table removes foreign elements from its container whenever it renders a table
        if (!messages.isConnected) {
            parent.appendChild(messages);
        }
        // Build via DOM: messages contain text from the DMN file and must not be parsed as HTML
        messages.replaceChildren(...items.map(result => {
            const message = document.createElement('div');
            message.className = 'message-' + severityOf(result);
            message.textContent = result.message;
            return message;
        }));
        messages.style.display = items.length > 0 ? "block" : "none";
    };
}

function log(...args) {
    console.log('[dmn-check]', ...args);
}
