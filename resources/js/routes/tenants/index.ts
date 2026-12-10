import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
export const select = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: select.url(options),
    method: 'post',
})

select.definition = {
    methods: ["post"],
    url: '/tenants/switch',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
select.url = (options?: RouteQueryOptions) => {
    return select.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
select.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: select.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
    const selectForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: select.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
        selectForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: select.url(options),
            method: 'post',
        })
    
    select.form = selectForm
const tenants = {
    select: Object.assign(select, select),
}

export default tenants