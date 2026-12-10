import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/catalog/tax-rates',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
export const update = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/catalog/tax-rates/{taxRate}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
update.url = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { taxRate: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { taxRate: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    taxRate: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        taxRate: typeof args.taxRate === 'object'
                ? args.taxRate.id
                : args.taxRate,
                }

    return update.definition.url
            .replace('{taxRate}', parsedArgs.taxRate.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
update.patch = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
    const updateForm = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
        updateForm.patch = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
export const destroy = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/catalog/tax-rates/{taxRate}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
destroy.url = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { taxRate: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { taxRate: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    taxRate: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        taxRate: typeof args.taxRate === 'object'
                ? args.taxRate.id
                : args.taxRate,
                }

    return destroy.definition.url
            .replace('{taxRate}', parsedArgs.taxRate.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
destroy.delete = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
    const destroyForm = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
        destroyForm.delete = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const taxRates = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default taxRates