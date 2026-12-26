package com.mindlog.support;

import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkTitle;

import java.time.LocalDate;

/** Obra de teste: só o que as asserções precisam, já que a entrada não tem mais título próprio. */
public final class Works {

    public static Work of(String canonicalTitle) {
        return of(canonicalTitle, null);
    }

    public static Work of(String canonicalTitle, LocalDate nextReleaseDate, TitleLanguage language, String title) {
        Work work = of(canonicalTitle, nextReleaseDate);
        WorkTitle name = new WorkTitle();
        name.setWork(work);
        name.setLanguage(language);
        name.setTitle(title);
        work.getTitles().add(name);
        return work;
    }

    public static Work of(String canonicalTitle, LocalDate nextReleaseDate) {
        Work work = new Work();
        work.setId(1L);
        work.setCanonicalTitle(canonicalTitle);
        work.setNextReleaseDate(nextReleaseDate);
        return work;
    }

    private Works() {}
}
