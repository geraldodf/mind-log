package com.mindlog.resources;

import com.mindlog.data.dtos.legal.AcceptDocumentsDTO;
import com.mindlog.data.dtos.legal.LegalDocumentDTO;
import com.mindlog.data.dtos.legal.LegalDocumentSummaryDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.services.legal.LegalDocumentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** {@code /documents} é público (ver WebSecurityConfig): lê-se antes de criar a conta. {@code /me} exige sessão. */
@RestController
@RequestMapping("/v1/legal")
@RequiredArgsConstructor
public class LegalResource {

    private final LegalDocumentService service;

    @GetMapping("/documents")
    public ResponseEntity<List<LegalDocumentSummaryDTO>> getCurrent() {
        return ResponseEntity.ok(service.getCurrent());
    }

    @GetMapping("/documents/{type}")
    public ResponseEntity<LegalDocumentDTO> getByType(@PathVariable LegalDocumentType type) {
        return ResponseEntity.ok(service.getByType(type));
    }

    @GetMapping("/me/pending")
    public ResponseEntity<List<LegalDocumentSummaryDTO>> getMyPending() {
        return ResponseEntity.ok(service.getMyPending());
    }

    @PostMapping("/me/acceptances")
    public ResponseEntity<Void> accept(@RequestBody @Valid AcceptDocumentsDTO dto) {
        service.accept(dto);
        return ResponseEntity.noContent().build();
    }
}
