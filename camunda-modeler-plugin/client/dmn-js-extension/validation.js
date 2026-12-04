const SERVER_URL = 'http://localhost:42000/validate';
const RETRY_SECONDS = 5;

/**
 * Returns a function that validates the DMN file on the dmn-check server and passes the found items to onResults.
 */
export function createValidation(eventBus, moddle, getDefinitions, onResults) {

    // Only the response to the latest request is shown, older ones may arrive later and would be outdated
    let latestRequest = 0;
    let timer;

    // Stops retrying after the view is closed
    eventBus.on('diagram.destroy', () => clearTimeout(timer));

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
            if (request !== latestRequest) {
                return;
            }
            const message = "dmn-check validation via " + SERVER_URL + " failed (" + error.message + ")";

            // fetch fails with a TypeError if the server is not reachable, e.g. because it is not started yet
            if (error instanceof TypeError) {
                onResults([{ message: message + ". Retrying every " + RETRY_SECONDS + " seconds." }]);
                clearTimeout(timer);
                timer = setTimeout(validate, RETRY_SECONDS * 1000);
            } else {
                onResults([{ message }]);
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

// Message with its severity, e.g. for tooltips that list the messages of several results
export function describe(result) {
    const severity = severityOf(result);
    return severity.charAt(0).toUpperCase() + severity.slice(1) + ': ' + result.message;
}

/**
 * Adds a box for messages that cannot be shown on an element and returns a function to replace its messages.
 */
export function createMessageBox(parent) {
    const messages = document.createElement("div");
    messages.classList.add('message-box');
    messages.style.display = "none";
    messages.title = "Click to dismiss until the next validation";
    messages.setAttribute('role', 'button');
    messages.tabIndex = 0;
    messages.addEventListener('click', () => messages.style.display = "none");
    messages.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            messages.style.display = "none";
        }
    });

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

/**
 * Passes the results to the Problems panel of the Camunda Modeler, see ProblemsPanelExtension. The container tells which
 * tab the results belong to. Returns whether the Problems panel shows the results.
 */
export function reportProblems(container, definitions, items) {
    const detail = {
        container,
        reports: items.map(result => toReport(definitions, result)),
        shown: false
    };
    // Listeners are called synchronously, so they can set shown
    window.dispatchEvent(new CustomEvent('dmn-check.problems', { detail }));
    return detail.shown;
}

function toReport(definitions, result) {
    // Results for the whole file, e.g. about the requirement graph, belong to the definitions
    const element = result.id === definitions.id
        ? definitions
        : (definitions.drgElement || []).find(drgElement => drgElement.id === result.drgElementId);
    const rules = element && element.decisionLogic && element.decisionLogic.rule || [];
    const ruleIndex = rules.findIndex(rule => rule.id === result.id);

    return {
        // Used to select the element when the report is clicked
        id: result.drgElementId,
        name: (element ? element.name || element.id : 'dmn-check') + (ruleIndex >= 0 ? ', rule ' + (ruleIndex + 1) : ''),
        message: result.message,
        category: severityOf(result) === 'error' ? 'error' : 'warn',
        meta: result.documentation ? { documentation: { url: result.documentation } } : {}
    };
}
