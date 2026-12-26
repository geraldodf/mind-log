package com.mindlog.data.dtos.work;

import com.mindlog.data.enums.TitleLanguage;

public record WorkTitleDTO(
        TitleLanguage language,
        String title
) {}
