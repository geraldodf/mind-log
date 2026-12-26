package com.mindlog.support;

import com.mindlog.data.models.Work;

import java.time.LocalDate;

/** Obra de teste: só o que as asserções precisam, já que a entrada não tem mais título próprio. */
public final class Works {

    public static Work of(String canonicalTitle) {
        return of(canonicalTitle, null);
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
