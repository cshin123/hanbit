package com.hanbit.auth;

import java.io.Serializable;

/**
 * The principal kept in the session after sign-in. It deliberately holds no password hash.
 * Controllers receive it with {@code @AuthenticationPrincipal SignedInUser user}.
 *
 * @param id    the account id, which is also the id of the user's progress document
 * @param email the lower-case email
 */
public record SignedInUser(String id, String email) implements Serializable {
}
