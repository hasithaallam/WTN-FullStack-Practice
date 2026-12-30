package com.edupulse.result.risk;

import java.util.List;

/**
 * Modular interface for academic risk assessment.
 * Currently backed by a transparent rule-based evaluator;
 * can be swapped with an ML-backed implementation without changing controllers.
 */
public interface AcademicRiskEvaluator {

    record RiskInput(
            Long studentId,
            String studentRollNumber,
            String studentName,
            double averageAttendance,
            double averagePercentage,
            double internalPercentage,
            double externalPercentage,
            int failedCourses,
            int totalCourses
    ) {}

    record RiskAssessment(
            Long studentId,
            String studentRollNumber,
            String studentName,
            String riskLevel,
            int riskScore,
            String modelType,
            double averageAttendance,
            double averagePercentage,
            int failedCourses,
            List<String> reasons,
            String recommendedAction
    ) {}

    RiskAssessment evaluate(RiskInput input);
}
