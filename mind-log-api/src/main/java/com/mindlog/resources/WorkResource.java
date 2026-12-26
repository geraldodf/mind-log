package com.mindlog.resources;

import com.mindlog.data.dtos.enrichment.EnrichmentQuotaDTO;
import com.mindlog.data.dtos.enrichment.EnrichmentResultDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkDetailDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.services.work.WorkService;
import com.mindlog.services.work.enrichment.WorkEnrichmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * O catálogo global de obras. Leitura aberta a qualquer usuário conectado, como o resto do app:
 * os nomes das obras não são de ninguém. Criar é de qualquer usuário; editar é do admin.
 */
@RestController
@RequestMapping("/v1/works")
@RequiredArgsConstructor
public class WorkResource {

    private final WorkService service;
    private final WorkEnrichmentService enrichmentService;

    @GetMapping
    public ResponseEntity<Page<WorkDTO>> search(
            @RequestParam(required = false) String term,
            @RequestParam(required = false) Long mediaTypeId,
            Pageable pageable) {
        return ResponseEntity.ok(service.search(term, mediaTypeId, pageable));
    }

    @GetMapping("/enrichment")
    public ResponseEntity<EnrichmentQuotaDTO> enrichmentQuota() {
        return ResponseEntity.ok(enrichmentService.quota());
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkDetailDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getDetail(id));
    }

    @PostMapping
    public ResponseEntity<WorkDTO> create(@RequestBody @Valid WorkSaveDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    /** Preenche com IA o que falta nos dados da obra. Só para obra que está na biblioteca de quem pede. */
    @PostMapping("/{id}/enrich")
    public ResponseEntity<EnrichmentResultDTO> enrich(@PathVariable Long id) {
        return ResponseEntity.ok(enrichmentService.enrichFromLibrary(id));
    }
}
