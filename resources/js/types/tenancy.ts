export type BranchSummary = {
    id: string;
    name: string;
    code: string;
    is_main: boolean;
};

export type Tenancy = {
    tenant: {
        id: string;
        name: string;
        business_type: string;
        timezone: string;
        currency: string;
        locale: string;
    } | null;
    membership: {
        id: string;
        is_owner: boolean;
        roles: string[];
    } | null;
    /** Every business the user can switch to. */
    tenants: { id: string; name: string }[];
    /** Active branches the member may work in. */
    branches: BranchSummary[];
    currentBranch: BranchSummary | null;
};

export type Option = {
    value: string;
    label: string;
};
