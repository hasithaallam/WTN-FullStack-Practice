package com.edupulse.result.service;

import com.edupulse.result.risk.RuleBasedAcademicRiskEvaluator;
import com.edupulse.result.risk.AcademicRiskEvaluator.RiskInput;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class ResultServiceTest {

    @SuppressWarnings("unchecked")
    private final ResultService service = new ResultService(
            mock(com.edupulse.result.repository.ExaminationRepository.class),
            mock(com.edupulse.result.repository.MarksEntryRepository.class),
            mock(com.edupulse.result.repository.SemesterResultRepository.class),
            mock(com.edupulse.result.repository.AcademicInterventionRepository.class),
            new RuleBasedAcademicRiskEvaluator(),
            mock(KafkaTemplate.class),
            false,
            "http://localhost:8085"
    );

    @Test
    void computeGrade_calculatesCorrectGradeAndPassStatus() {
        var pass = service.computeGrade(new BigDecimal("35"), new BigDecimal("52"),
                new BigDecimal("40"), new BigDecimal("60"), new BigDecimal("40"));
        assertEquals(new BigDecimal("87.00"), pass.total());
        assertEquals("A+", pass.grade());
        assertEquals("PASS", pass.passStatus());

        var fail = service.computeGrade(new BigDecimal("12"), new BigDecimal("18"),
                new BigDecimal("40"), new BigDecimal("60"), new BigDecimal("40"));
        assertEquals("F", fail.grade());
        assertEquals("FAIL", fail.passStatus());
    }

    @Test
    void computeGrade_rejectsMarksOverLimit() {
        assertThrows(IllegalArgumentException.class, () ->
                service.computeGrade(new BigDecimal("45"), new BigDecimal("50"),
                        new BigDecimal("40"), new BigDecimal("60"), new BigDecimal("40")));
    }

    @Test
    void riskEvaluator_classifiesHighMediumLowCorrectlyWithReasons() {
        var evaluator = new RuleBasedAcademicRiskEvaluator();

        var high = evaluator.evaluate(new RiskInput(3L, "CS03", "Priya", 50.0, 32.0, 40.0, 28.0, 2, 2));
        assertEquals("HIGH", high.riskLevel());
        assertTrue(high.riskScore() >= 55);
        assertFalse(high.reasons().isEmpty());
        assertEquals("RULE_BASED_V1", high.modelType());

        var med = evaluator.evaluate(new RiskInput(2L, "CS02", "Arjun", 70.0, 54.0, 62.0, 48.0, 0, 2));
        assertEquals("MEDIUM", med.riskLevel());

        var low = evaluator.evaluate(new RiskInput(1L, "CS01", "Hasitha", 92.0, 88.0, 90.0, 86.0, 0, 3));
        assertEquals("LOW", low.riskLevel());
    }
}
