import DmnCheckJsExtension from './DmnCheckJsExtension';
import DmnCheckDecisionTableExtension from './DmnCheckDecisionTableExtension';

export const DrdModule = {
    __init__: [ 'dmnCheckPlugin' ],
    dmnCheckPlugin: [ 'type', DmnCheckJsExtension ]
};

export const DecisionTableModule = {
    __init__: [ 'dmnCheckPlugin' ],
    dmnCheckPlugin: [ 'type', DmnCheckDecisionTableExtension ]
};
