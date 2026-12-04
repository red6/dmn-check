import { useEffect } from 'camunda-modeler-plugin-helpers/vendor/react.js';

/**
 * Shows the results of dmn-check in the Problems panel. The Camunda Modeler does not lint DMN files and offers no API for
 * that, so this sets the linting state of the app directly.
 */
export default function ProblemsPanelExtension({ _getFromApp }) {

    useEffect(() => {
        function showProblems(event) {
            const { container, reports } = event.detail;

            // Results can only be assigned to the active tab, as the views of other tabs are hidden
            if (container.offsetParent !== null) {
                _getFromApp('setLintingState')(_getFromApp('state').activeTab, reports);
            }
        }

        window.addEventListener('dmn-check.problems', showProblems);
        return () => window.removeEventListener('dmn-check.problems', showProblems);
    }, []);

    return null;
}
