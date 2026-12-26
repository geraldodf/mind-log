package com.mindlog.resources;

import com.mindlog.data.dtos.collection.CollectionDTO;
import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.services.collection.MediaCollectionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Sagas, trilogias e franquias. Mesma regra do catálogo: qualquer usuário cria, só o admin edita. */
@RestController
@RequestMapping("/v1/collections")
@RequiredArgsConstructor
public class CollectionResource {

    private final MediaCollectionService service;

    @GetMapping
    public ResponseEntity<Page<CollectionDTO>> search(
            @RequestParam(required = false) String term,
            Pageable pageable) {
        return ResponseEntity.ok(service.search(term, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CollectionDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<CollectionDTO> create(@RequestBody @Valid CollectionSaveDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }
}
