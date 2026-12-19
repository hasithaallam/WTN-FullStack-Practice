package com.wipro.marks_service.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.wipro.marks_service.model.Marks;
import com.wipro.marks_service.service.MarksService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/marks")
public class MarksController {

    private final MarksService marksService;

    public MarksController(MarksService marksService) {
        this.marksService = marksService;
    }

    @GetMapping
    public ResponseEntity<List<Marks>> getAllMarks() {
        return ResponseEntity.ok(marksService.getAllMarks());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Marks> getMarksById(@PathVariable Long id) {
        return marksService.getMarksById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Marks> addMarks(@Valid @RequestBody Marks marks) {
        Marks savedMarks = marksService.saveMarks(marks);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedMarks);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Marks> updateMarks(
            @PathVariable Long id, @Valid @RequestBody Marks marks) {

        return marksService.getMarksById(id)
                .map(existingMarks -> {
                    marks.setMarksId(id);
                    Marks updatedMarks = marksService.saveMarks(marks);
                    return ResponseEntity.ok(updatedMarks);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMarks(@PathVariable Long id) {

        if (marksService.getMarksById(id).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        marksService.deleteMarks(id);
        return ResponseEntity.noContent().build();
    }
}