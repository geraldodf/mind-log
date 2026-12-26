package com.mindlog.resources;

import com.mindlog.data.dtos.collection.CollectionDTO;
import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.data.dtos.work.WorkAdminDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkMergeDTO;
import com.mindlog.data.dtos.work.WorkMergeResultDTO;
import com.mindlog.data.dtos.work.WorkPartDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.data.dtos.enrichment.EnrichBatchDTO;
import com.mindlog.data.dtos.enrichment.EnrichmentResultDTO;
import com.mindlog.services.catalog.AdminCatalogService;
import com.mindlog.services.work.enrichment.WorkEnrichmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** O catálogo pelo lado do admin: corrigir obra, fundir duplicata, manter temporadas e coleções. */
@RestController
@RequestMapping("/v1/admin/catalog")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminCatalogResource {

    private final AdminCatalogService service;
    private final WorkEnrichmentService enrichmentService;

    @GetMapping("/works")
    public ResponseEntity<Page<WorkAdminDTO>> listWorks(@RequestParam(required = false) String term,
                                                        Pageable pageable) {
        return ResponseEntity.ok(service.listWorks(term, pageable));
    }

    @PutMapping("/works/{id}")
    public ResponseEntity<WorkDTO> updateWork(@PathVariable Long id, @RequestBody @Valid WorkSaveDTO dto) {
        return ResponseEntity.ok(service.updateWork(id, dto));
    }

    @DeleteMapping("/works/{id}")
    public ResponseEntity<Void> deleteWork(@PathVariable Long id) {
        service.deleteWork(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/works/{id}/merge")
    public ResponseEntity<WorkMergeResultDTO> merge(@PathVariable Long id,
                                                    @RequestBody @Valid WorkMergeDTO dto) {
        return ResponseEntity.ok(service.merge(id, dto.targetWorkId()));
    }

    @GetMapping("/works/{id}/parts")
    public ResponseEntity<List<WorkPartDTO>> getParts(@PathVariable Long id) {
        return ResponseEntity.ok(service.getParts(id));
    }

    @PutMapping("/works/{id}/parts")
    public ResponseEntity<List<WorkPartDTO>> replaceParts(@PathVariable Long id,
                                                          @RequestBody List<@Valid WorkPartDTO> parts) {
        return ResponseEntity.ok(service.replaceParts(id, parts));
    }

    @GetMapping("/collections")
    public ResponseEntity<Page<CollectionDTO>> listCollections(@RequestParam(required = false) String term,
                                                               Pageable pageable) {
        return ResponseEntity.ok(service.listCollections(term, pageable));
    }

    @PutMapping("/collections/{id}")
    public ResponseEntity<CollectionDTO> updateCollection(@PathVariable Long id,
                                                          @RequestBody @Valid CollectionSaveDTO dto) {
        return ResponseEntity.ok(service.updateCollection(id, dto));
    }

    /** O lote: uma chamada ao modelo por obra, parando quando o limite diário do admin acaba. */
    @PostMapping("/enrich")
    public ResponseEntity<List<EnrichmentResultDTO>> enrich(@RequestBody @Valid EnrichBatchDTO dto) {
        return ResponseEntity.ok(enrichmentService.enrichBatch(dto.workIds()));
    }

    @DeleteMapping("/collections/{id}")
    public ResponseEntity<Void> deleteCollection(@PathVariable Long id) {
        service.deleteCollection(id);
        return ResponseEntity.noContent().build();
    }
}
