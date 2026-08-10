package com.maintix.tenant;

import java.util.UUID;

/**
 * Thread-local holder for the current organization ID extracted from the JWT.
 * Set by TenantFilter at the start of each request and cleared at the end.
 * Use TenantContext.getCurrentOrganizationId() anywhere in the service layer
 * to get the org of the currently-authenticated user.
 */
public final class TenantContext {

    private static final ThreadLocal<UUID> CURRENT_ORG = new ThreadLocal<>();

    private TenantContext() {}

    public static UUID getCurrentOrganizationId() {
        return CURRENT_ORG.get();
    }

    public static void setCurrentOrganizationId(UUID orgId) {
        CURRENT_ORG.set(orgId);
    }

    public static void clear() {
        CURRENT_ORG.remove();
    }

    /**
     * Returns the org ID or throws if no tenant context is present.
     * Use this when you need to guarantee a tenant exists.
     */
    public static UUID requireOrg() {
        UUID org = getCurrentOrganizationId();
        if (org == null) {
            throw new IllegalStateException(
                "No tenant context. Make sure TenantFilter is active and the request has a valid JWT."
            );
        }
        return org;
    }
}
