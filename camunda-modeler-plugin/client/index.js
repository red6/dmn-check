import {
  registerDmnJSPlugin,
} from 'camunda-modeler-plugin-helpers';

import { DecisionTableModule, DrdModule } from './dmn-js-extension';

registerDmnJSPlugin(DrdModule, 'drd');
registerDmnJSPlugin(DecisionTableModule, 'decisionTable');
