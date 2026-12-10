import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/inventory',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::index
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:31
 * @route '/inventory'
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
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::store
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:85
 * @route '/inventory/items'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/inventory/items',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::store
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:85
 * @route '/inventory/items'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::store
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:85
 * @route '/inventory/items'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::store
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:85
 * @route '/inventory/items'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::store
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:85
 * @route '/inventory/items'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::update
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:129
 * @route '/inventory/items/{item}'
 */
export const update = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/inventory/items/{item}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::update
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:129
 * @route '/inventory/items/{item}'
 */
update.url = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { item: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { item: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    item: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        item: typeof args.item === 'object'
                ? args.item.id
                : args.item,
                }

    return update.definition.url
            .replace('{item}', parsedArgs.item.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::update
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:129
 * @route '/inventory/items/{item}'
 */
update.patch = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::update
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:129
 * @route '/inventory/items/{item}'
 */
    const updateForm = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::update
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:129
 * @route '/inventory/items/{item}'
 */
        updateForm.patch = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::destroy
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:166
 * @route '/inventory/items/{item}'
 */
export const destroy = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/inventory/items/{item}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::destroy
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:166
 * @route '/inventory/items/{item}'
 */
destroy.url = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { item: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { item: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    item: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        item: typeof args.item === 'object'
                ? args.item.id
                : args.item,
                }

    return destroy.definition.url
            .replace('{item}', parsedArgs.item.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::destroy
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:166
 * @route '/inventory/items/{item}'
 */
destroy.delete = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::destroy
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:166
 * @route '/inventory/items/{item}'
 */
    const destroyForm = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::destroy
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:166
 * @route '/inventory/items/{item}'
 */
        destroyForm.delete = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::adjust
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:179
 * @route '/inventory/items/{item}/adjust'
 */
export const adjust = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: adjust.url(args, options),
    method: 'post',
})

adjust.definition = {
    methods: ["post"],
    url: '/inventory/items/{item}/adjust',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::adjust
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:179
 * @route '/inventory/items/{item}/adjust'
 */
adjust.url = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { item: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { item: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    item: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        item: typeof args.item === 'object'
                ? args.item.id
                : args.item,
                }

    return adjust.definition.url
            .replace('{item}', parsedArgs.item.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::adjust
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:179
 * @route '/inventory/items/{item}/adjust'
 */
adjust.post = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: adjust.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::adjust
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:179
 * @route '/inventory/items/{item}/adjust'
 */
    const adjustForm = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: adjust.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\InventoryController::adjust
 * @see app/Modules/Inventory/Http/Controllers/InventoryController.php:179
 * @route '/inventory/items/{item}/adjust'
 */
        adjustForm.post = (args: { item: string | { id: string } } | [item: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: adjust.url(args, options),
            method: 'post',
        })
    
    adjust.form = adjustForm
const InventoryController = { index, store, update, destroy, adjust }

export default InventoryController