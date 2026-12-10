import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/catalog/categories',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::store
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
export const update = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/catalog/categories/{category}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
update.url = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { category: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { category: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    category: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        category: typeof args.category === 'object'
                ? args.category.id
                : args.category,
                }

    return update.definition.url
            .replace('{category}', parsedArgs.category.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
update.patch = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::update
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
    const updateForm = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
        updateForm.patch = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
export const destroy = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/catalog/categories/{category}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
destroy.url = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { category: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { category: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    category: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        category: typeof args.category === 'object'
                ? args.category.id
                : args.category,
                }

    return destroy.definition.url
            .replace('{category}', parsedArgs.category.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
destroy.delete = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroy
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
    const destroyForm = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
        destroyForm.delete = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const categories = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default categories