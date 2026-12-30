package com.edupulse.result.risk;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Transparent, explainable rule-based academic risk prediction engine.
 * NOTE: This is explicitly a deterministic weighted rule engine (not a trained ML model).
 */
@Component
public class RuleBasedAcademicRiskEvaluator implements AcademicRiskEvaluator {

    @Override
    public RiskAssessment evaluate(RiskInput input) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        // Attendance rules (max 40 pts)
        if (input.averageAttendance() > 0) {
            if (input.averageAttendance() < 60.0) {
                score += 40;
                reasons.add(String.format("Critically low attendance (%.1f%% < 60%%)", input.averageAttendance()));
            } else if (input.averageAttendance() < 75.0) {
                score += 25;
                reasons.add(String.format("Attendance below required 75%% threshold (%.1f%%)", input.averageAttendance()));
            } else if (input.averageAttendance() < 82.0) {
                score += 8;
                reasons.add(String.format("Borderline attendance (%.1f%%); monitor closely", input.averageAttendance()));
            }
        }

        // Overall marks rules (max 40 pts)
        if (input.totalCourses() > 0) {
            if (input.averagePercentage() < 45.0) {
                score += 40;
                reasons.add(String.format("Critically low average marks (%.1f%% < 45%%)", input.averagePercentage()));
            } else if (input.averagePercentage() < 60.0) {
                score += 22;
                reasons.add(String.format("Below-target average marks (%.1f%% < 60%%)", input.averagePercentage()));
            } else if (input.averagePercentage() < 70.0) {
                score += 8;
                reasons.add(String.format("Moderate academic score (%.1f%%)", input.averagePercentage()));
            }
        }

        // Failed courses rule (max 30 pts)
        if (input.failedCourses() >= 2) {
            score += 30;
            reasons.add("Failed " + input.failedCourses() + " courses in current evaluation");
        } else if (input.failedCourses() == 1) {
            score += 18;
            reasons.add("Failed 1 course requiring remedial support");
        }

        // Internal vs External gap rule (max 10 pts)
        if (input.internalPercentage() > 0 && input.externalPercentage() > 0
                && (input.internalPercentage() - input.externalPercentage()) >= 20.0) {
            score += 10;
            reasons.add(String.format("Large drop from internals (%.1f%%) to externals (%.1f%%)",
                    input.internalPercentage(), input.externalPercentage()));
        }

        score = Math.min(score, 100);
        String level;
        String action;
        if (score >= 55) {
            level = "HIGH";
            action = "Schedule immediate 1-on-1 faculty counselling, notify guardian if needed, and assign remedial plan.";
        } else if (score >= 25) {
            level = "MEDIUM";
            action = "Assign mentoring check-in, weekly attendance follow-up, and targeted practice worksheets.";
        } else {
            level = "LOW";
            action = "Student is on track. Encourage continued participation and peer mentoring opportunities.";
        }

        if (reasons.isEmpty()) {
            reasons.add("Consistent attendance and strong academic scores across enrolled courses");
        }

        return new RiskAssessment(
                input.studentId(),
                input.studentRollNumber(),
                input.studentName(),
                level,
                score,
                "RULE_BASED_V1",
                input.averageAttendance(),
                input.averagePercentage(),
                input.failedCourses(),
                reasons,
                action
        );
    }
}
