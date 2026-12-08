package com.northwindlending.devkit.errormodel;

import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;

/** The stable {@code type} URI of each error kind, derived from its error code (INT-006, COD-010). */
public final class ProblemTypes {

    /** Every problem type URI starts with this. */
    public static final String BASE = "https://problems.northwind-lending.example/";

    private static final Pattern CODE = Pattern.compile("[A-Z][A-Z0-9]*(_[A-Z0-9]+)*");

    private ProblemTypes() {}

    /**
     * Returns the type URI of an error code: {@code ASSET_NOT_FOUND} becomes {@code <BASE>asset-not-found}.
     *
     * @throws IllegalArgumentException when the code is not in UPPER_SNAKE_CASE
     */
    public static URI of(String code) {
        if (code == null || !CODE.matcher(code).matches()) {
            throw new IllegalArgumentException("error code " + code + " is not in UPPER_SNAKE_CASE");
        }
        return URI.create(BASE + code.toLowerCase(Locale.ROOT).replace('_', '-'));
    }
}
