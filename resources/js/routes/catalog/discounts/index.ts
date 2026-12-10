import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::store
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:25
 * @route '/catalog/discounts'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/catalog/discounts',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::store
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:25
 * @route '/catalog/discounts'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::store
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:25
 * @route '/catalog/discounts'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::store
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:25
 * @route '/catalog/discounts'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::store
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:25
 * @route '/catalog/discounts'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::update
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:35
 * @route '/catalog/discounts/{discount}'
 */
export const update = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

update.definition = {
    methods: ["put"],
    url: '/catalog/discounts/{discount}',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::update
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:35
 * @route '/catalog/discounts/{discount}'
 */
update.url = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { discount: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { discount: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    discount: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        discount: typeof args.discount === 'object'
                ? args.discount.id
                : args.discount,
                }

    return update.definition.url
            .replace('{discount}', parsedArgs.discount.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::update
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:35
 * @route '/catalog/discounts/{discount}'
 */
update.put = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::update
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:35
 * @route '/catalog/discounts/{discount}'
 */
    const updateForm = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::update
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:35
 * @route '/catalog/discounts/{discount}'
 */
        updateForm.put = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::destroy
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:45
 * @route '/catalog/discounts/{discount}'
 */
export const destroy = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/catalog/discounts/{discount}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::destroy
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:45
 * @route '/catalog/discounts/{discount}'
 */
destroy.url = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { discount: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { discount: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    discount: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        discount: typeof args.discount === 'object'
                ? args.discount.id
                : args.discount,
                }

    return destroy.definition.url
            .replace('{discount}', parsedArgs.discount.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::destroy
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:45
 * @route '/catalog/discounts/{discount}'
 */
destroy.delete = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::destroy
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:45
 * @route '/catalog/discounts/{discount}'
 */
    const destroyForm = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\DiscountController::destroy
 * @see app/Modules/Catalog/Http/Controllers/DiscountController.php:45
 * @route '/catalog/discounts/{discount}'
 */
        destroyForm.delete = (args: { discount: string | { id: string } } | [discount: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const discounts = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default discounts