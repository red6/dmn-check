package de.redsix.dmncheck.validators;

import de.redsix.dmncheck.result.Severity;
import de.redsix.dmncheck.result.ValidationResult;
import de.redsix.dmncheck.util.Util;
import de.redsix.dmncheck.validators.core.SimpleValidator;
import de.redsix.dmncheck.validators.core.ValidationContext;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.operaton.bpm.model.dmn.HitPolicy;
import org.operaton.bpm.model.dmn.instance.DecisionTable;
import org.operaton.bpm.model.dmn.instance.Rule;
import org.operaton.bpm.model.xml.instance.ModelElementInstance;

public class ConflictingRuleValidator extends SimpleValidator<DecisionTable> {

    @Override
    public Optional<String> documentation() {
        return Optional.of("https://github.com/red6/dmn-check#conflicting-rules");
    }

    @Override
    public Class<DecisionTable> getClassUnderValidation() {
        return DecisionTable.class;
    }

    @Override
    public boolean isApplicable(final DecisionTable decisionTable, final ValidationContext validationContext) {
        return true;
    }

    @Override
    public List<ValidationResult> validate(final DecisionTable decisionTable, final ValidationContext validationContext) {
        return decisionTable.getRules().stream()
                .collect(Collectors.groupingBy(ConflictingRuleValidator::extractInputEntriesTextContent))
                .values()
                .stream()
                .map(rules -> rules.stream()
                        // Explicit types until https://github.com/typetools/checker-framework/issues/7064 is fixed.
                        .collect(Collectors.<Rule, TreeSet<Rule>>toCollection(() -> new TreeSet<>(Comparator.comparing(
                                ConflictingRuleValidator::extractInputAndOutputEntriesTextContent)))))
                .filter(rules -> rules.size() > 1)
                .map(rules -> ValidationResult.init
                        .message("Rule is conflicting with rules "
                                + rules.stream().skip(1).map(Util::ruleNumber).toList())
                        .severity(
                                EnumSet.of(HitPolicy.COLLECT, HitPolicy.RULE_ORDER)
                                                .contains(decisionTable.getHitPolicy())
                                        ? Severity.WARNING
                                        : Severity.ERROR)
                        .element(rules.first())
                        .build())
                .toList();
    }

    private static List<String> extractInputEntriesTextContent(final Rule rule) {
        return rule.getInputEntries().stream()
                .map(ModelElementInstance::getTextContent)
                .toList();
    }

    private static String extractInputAndOutputEntriesTextContent(final Rule rule) {
        return Stream.concat(rule.getInputEntries().stream(), rule.getOutputEntries().stream())
                .map(ModelElementInstance::getTextContent)
                .collect(Collectors.joining());
    }
}
