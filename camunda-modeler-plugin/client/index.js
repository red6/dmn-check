import {
  registerClientExtension,
  registerDmnJSPlugin,
} from 'camunda-modeler-plugin-helpers';

import { DecisionTableModule, DrdModule } from './dmn-js-extension';
import ProblemsPanelExtension from './ProblemsPanelExtension';

registerDmnJSPlugin(DrdModule, 'drd');
registerDmnJSPlugin(DecisionTableModule, 'decisionTable');
registerClientExtension(ProblemsPanelExtension);
