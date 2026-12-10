import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/catalog/products',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::index
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:25
 * @route '/catalog/products'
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
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
export const create = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})

create.definition = {
    methods: ["get","head"],
    url: '/catalog/products/create',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
create.url = (options?: RouteQueryOptions) => {
    return create.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
create.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
create.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: create.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
    const createForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: create.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
        createForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::create
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:69
 * @route '/catalog/products/create'
 */
        createForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    create.form = createForm
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::store
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:79
 * @route '/catalog/products'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/catalog/products',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::store
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:79
 * @route '/catalog/products'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::store
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:79
 * @route '/catalog/products'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::store
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:79
 * @route '/catalog/products'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::store
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:79
 * @route '/catalog/products'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
export const edit = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(args, options),
    method: 'get',
})

edit.definition = {
    methods: ["get","head"],
    url: '/catalog/products/{product}/edit',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
edit.url = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { product: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { product: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    product: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        product: typeof args.product === 'object'
                ? args.product.id
                : args.product,
                }

    return edit.definition.url
            .replace('{product}', parsedArgs.product.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
edit.get = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
edit.head = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: edit.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
    const editForm = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: edit.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
        editForm.get = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::edit
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:88
 * @route '/catalog/products/{product}/edit'
 */
        editForm.head = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    edit.form = editForm
/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::update
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:125
 * @route '/catalog/products/{product}'
 */
export const update = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

update.definition = {
    methods: ["put"],
    url: '/catalog/products/{product}',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::update
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:125
 * @route '/catalog/products/{product}'
 */
update.url = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { product: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { product: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    product: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        product: typeof args.product === 'object'
                ? args.product.id
                : args.product,
                }

    return update.definition.url
            .replace('{product}', parsedArgs.product.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::update
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:125
 * @route '/catalog/products/{product}'
 */
update.put = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::update
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:125
 * @route '/catalog/products/{product}'
 */
    const updateForm = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::update
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:125
 * @route '/catalog/products/{product}'
 */
        updateForm.put = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Modules\Catalog\Http\Controllers\ProductController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:137
 * @route '/catalog/products/{product}'
 */
export const destroy = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/catalog/products/{product}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:137
 * @route '/catalog/products/{product}'
 */
destroy.url = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { product: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { product: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    product: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        product: typeof args.product === 'object'
                ? args.product.id
                : args.product,
                }

    return destroy.definition.url
            .replace('{product}', parsedArgs.product.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:137
 * @route '/catalog/products/{product}'
 */
destroy.delete = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:137
 * @route '/catalog/products/{product}'
 */
    const destroyForm = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ProductController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ProductController.php:137
 * @route '/catalog/products/{product}'
 */
        destroyForm.delete = (args: { product: string | { id: string } } | [product: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const products = {
    index: Object.assign(index, index),
create: Object.assign(create, create),
store: Object.assign(store, store),
edit: Object.assign(edit, edit),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default products