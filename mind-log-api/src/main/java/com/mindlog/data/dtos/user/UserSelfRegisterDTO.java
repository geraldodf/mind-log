package com.mindlog.data.dtos.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.mindlog.data.dtos.legal.AcceptedDocumentDTO;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UserSelfRegisterDTO(
        @NotBlank(message = "Campo Nome é obrigatório.")
        @Size(min = 5, max = 255, message = "É necessário informar um nome entre 5 e 255 caracteres.")
        String name,

        @NotBlank(message = "Campo Username é obrigatório.")
        @Size(min = 4, max = 255, message = "É necessário informar um username entre 4 e 255 caracteres.")
        String username,

        @NotBlank(message = "Campo Email é obrigatório.")
        @Size(min = 5, max = 255, message = "É necessário informar um email entre 5 e 255 caracteres.")
        @Email(message = "É necessário informar um e-mail válido.")
        String email,

        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
        @NotBlank(message = "Campo Senha é obrigatório.")
        @Size(min = 8, max = 30, message = "É necessário informar uma senha entre 8 e 30 caracteres.")
        @Pattern(regexp = "^[^\\s]*$", message = "Senha não pode conter espaços.")
        String password,

        // Sem isto a API criaria conta sem aceite para quem chamasse o endpoint por fora da tela.
        @NotEmpty(message = "É necessário aceitar os Termos de Uso e a Política de Privacidade.")
        List<@Valid @NotNull AcceptedDocumentDTO> acceptedDocuments
) {
}
