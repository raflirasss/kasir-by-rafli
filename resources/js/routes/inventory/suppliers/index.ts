import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/inventory/suppliers',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::index
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:22
 * @route '/inventory/suppliers'
 */
        indexForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    index.form = indexForm
/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::store
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:39
 * @route '/inventory/suppliers'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/inventory/suppliers',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::store
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:39
 * @route '/inventory/suppliers'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::store
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:39
 * @route '/inventory/suppliers'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::store
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:39
 * @route '/inventory/suppliers'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::store
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:39
 * @route '/inventory/suppliers'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::update
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:56
 * @route '/inventory/suppliers/{supplier}'
 */
export const update = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/inventory/suppliers/{supplier}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::update
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:56
 * @route '/inventory/suppliers/{supplier}'
 */
update.url = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { supplier: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { supplier: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    supplier: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        supplier: typeof args.supplier === 'object'
                ? args.supplier.id
                : args.supplier,
                }

    return update.definition.url
            .replace('{supplier}', parsedArgs.supplier.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::update
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:56
 * @route '/inventory/suppliers/{supplier}'
 */
update.patch = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::update
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:56
 * @route '/inventory/suppliers/{supplier}'
 */
    const updateForm = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::update
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:56
 * @route '/inventory/suppliers/{supplier}'
 */
        updateForm.patch = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::destroy
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:72
 * @route '/inventory/suppliers/{supplier}'
 */
export const destroy = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/inventory/suppliers/{supplier}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::destroy
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:72
 * @route '/inventory/suppliers/{supplier}'
 */
destroy.url = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { supplier: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { supplier: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    supplier: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        supplier: typeof args.supplier === 'object'
                ? args.supplier.id
                : args.supplier,
                }

    return destroy.definition.url
            .replace('{supplier}', parsedArgs.supplier.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::destroy
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:72
 * @route '/inventory/suppliers/{supplier}'
 */
destroy.delete = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::destroy
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:72
 * @route '/inventory/suppliers/{supplier}'
 */
    const destroyForm = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\SupplierController::destroy
 * @see app/Modules/Inventory/Http/Controllers/SupplierController.php:72
 * @route '/inventory/suppliers/{supplier}'
 */
        destroyForm.delete = (args: { supplier: string | { id: string } } | [supplier: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const suppliers = {
    index: Object.assign(index, index),
store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default suppliers