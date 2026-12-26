package com.mindlog.services.profile;

import com.mindlog.data.enums.Recommendation;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.enums.Visibility;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Status;
import com.mindlog.data.models.User;
import com.mindlog.data.models.UserMedia;
import com.mindlog.support.Works;
import com.mindlog.repositories.FollowRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.UserRepository;
import com.mindlog.services.work.WorkService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicProfileServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private FollowRepository followRepository;
    @Spy private WorkService workService = new WorkService(null, null, null);

    @InjectMocks
    private PublicProfileService service;

    @Test
    void getPublicMedia_shouldExposeOnlyWhatTheProfileScreenShows() {
        JsonNode item = publicItemAsJson();

        assertThat(item.propertyNames()).containsExactlyInAnyOrder(
                "id", "title", "titles", "mediaTypeName", "statusName", "rating", "feelings", "recommendation");
        assertThat(item.get("title").asString()).isEqualTo("Dune");
        assertThat(item.get("mediaTypeName").asString()).isEqualTo("Movie");
        assertThat(item.get("statusName").asString()).isEqualTo("Completed");
        assertThat(item.get("rating").asInt()).isEqualTo(5);
        assertThat(item.get("feelings").get(0).asString()).isEqualTo("🔥");
        assertThat(item.get("recommendation").asString()).isEqualTo("RECOMMEND");
        assertThat(item.get("titles").get(0).get("title").asString()).isEqualTo("Duna");
    }

    @Test
    void getPublicMedia_shouldNeverLeakNotesReviewOrDates() {
        JsonNode item = publicItemAsJson();

        assertThat(item.toString()).doesNotContain("private note", "private review", "2026-01-02", "2026-03-04", "2026-05-06");
        assertThat(item.has("notes")).isFalse();
        assertThat(item.has("review")).isFalse();
    }

    private JsonNode publicItemAsJson() {
        User owner = new User();
        owner.setId(1L);
        when(userRepository.findUserByUsername("owner")).thenReturn(Optional.of(owner));
        when(userMediaRepository.findPublicByUserIdFiltered(1L, null, null, PageRequest.of(0, 12)))
                .thenReturn(new PageImpl<>(List.of(fullEntry(owner))));

        Object item = service.getPublicMedia("owner", null, null, PageRequest.of(0, 12)).getContent().get(0);
        return JsonMapper.builder().build().valueToTree(item);
    }

    /** Entrada com todos os campos preenchidos: o que vazar aparece no JSON. */
    private UserMedia fullEntry(User owner) {
        MediaType type = new MediaType();
        type.setId(1L);
        type.setName("Movie");
        type.setIsSystem(true);
        Status status = new Status();
        status.setId(3L);
        status.setName("Completed");
        status.setIsSystem(true);

        UserMedia media = new UserMedia();
        media.setId(10L);
        media.setUser(owner);
        media.setWork(Works.of("Dune", LocalDate.of(2026, 5, 6), TitleLanguage.PT_BR, "Duna"));
        media.setMediaType(type);
        media.setStatus(status);
        media.setRating(5);
        media.setFeelings(List.of("🔥"));
        media.setRecommendation(Recommendation.RECOMMEND);
        media.setStartDate(LocalDate.of(2026, 1, 2));
        media.setEndDate(LocalDate.of(2026, 3, 4));
        media.setNotes("private note");
        media.setReview("private review");
        media.setVisibility(Visibility.PUBLIC);
        media.setIsFavorite(true);
        media.setTopRank(1);
        media.setCreatedAt(Instant.now());
        media.setUpdatedAt(Instant.now());
        return media;
    }
}
