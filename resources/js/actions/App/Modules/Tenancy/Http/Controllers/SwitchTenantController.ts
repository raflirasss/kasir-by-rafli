import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
const SwitchTenantController = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: SwitchTenantController.url(options),
    method: 'post',
})

SwitchTenantController.definition = {
    methods: ["post"],
    url: '/tenants/switch',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
SwitchTenantController.url = (options?: RouteQueryOptions) => {
    return SwitchTenantController.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
SwitchTenantController.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: SwitchTenantController.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
    const SwitchTenantControllerForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: SwitchTenantController.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Tenancy\Http\Controllers\SwitchTenantController::__invoke
 * @see app/Modules/Tenancy/Http/Controllers/SwitchTenantController.php:18
 * @route '/tenants/switch'
 */
        SwitchTenantControllerForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: SwitchTenantController.url(options),
            method: 'post',
        })
    
    SwitchTenantController.form = SwitchTenantControllerForm
export default SwitchTenantController