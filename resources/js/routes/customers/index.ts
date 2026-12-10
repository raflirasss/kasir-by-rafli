import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/customers',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::index
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:33
 * @route '/customers'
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
* @see \App\Modules\Customers\Http\Controllers\CustomerController::program
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:232
 * @route '/customers/program'
 */
export const program = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: program.url(options),
    method: 'put',
})

program.definition = {
    methods: ["put"],
    url: '/customers/program',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::program
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:232
 * @route '/customers/program'
 */
program.url = (options?: RouteQueryOptions) => {
    return program.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::program
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:232
 * @route '/customers/program'
 */
program.put = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: program.url(options),
    method: 'put',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::program
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:232
 * @route '/customers/program'
 */
    const programForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: program.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::program
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:232
 * @route '/customers/program'
 */
        programForm.put = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: program.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    program.form = programForm
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
export const show = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/customers/{customer}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
show.url = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { customer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { customer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    customer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        customer: typeof args.customer === 'object'
                ? args.customer.id
                : args.customer,
                }

    return show.definition.url
            .replace('{customer}', parsedArgs.customer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
show.get = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
show.head = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
    const showForm = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
        showForm.get = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::show
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:69
 * @route '/customers/{customer}'
 */
        showForm.head = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::update
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:104
 * @route '/customers/{customer}'
 */
export const update = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/customers/{customer}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::update
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:104
 * @route '/customers/{customer}'
 */
update.url = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { customer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { customer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    customer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        customer: typeof args.customer === 'object'
                ? args.customer.id
                : args.customer,
                }

    return update.definition.url
            .replace('{customer}', parsedArgs.customer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::update
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:104
 * @route '/customers/{customer}'
 */
update.patch = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::update
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:104
 * @route '/customers/{customer}'
 */
    const updateForm = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::update
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:104
 * @route '/customers/{customer}'
 */
        updateForm.patch = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Modules\Customers\Http\Controllers\CustomerController::points
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:142
 * @route '/customers/{customer}/points'
 */
export const points = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: points.url(args, options),
    method: 'post',
})

points.definition = {
    methods: ["post"],
    url: '/customers/{customer}/points',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::points
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:142
 * @route '/customers/{customer}/points'
 */
points.url = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { customer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { customer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    customer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        customer: typeof args.customer === 'object'
                ? args.customer.id
                : args.customer,
                }

    return points.definition.url
            .replace('{customer}', parsedArgs.customer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::points
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:142
 * @route '/customers/{customer}/points'
 */
points.post = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: points.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::points
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:142
 * @route '/customers/{customer}/points'
 */
    const pointsForm = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: points.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::points
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:142
 * @route '/customers/{customer}/points'
 */
        pointsForm.post = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: points.url(args, options),
            method: 'post',
        })
    
    points.form = pointsForm
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
export const exportMethod = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: exportMethod.url(args, options),
    method: 'get',
})

exportMethod.definition = {
    methods: ["get","head"],
    url: '/customers/{customer}/export',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
exportMethod.url = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { customer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { customer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    customer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        customer: typeof args.customer === 'object'
                ? args.customer.id
                : args.customer,
                }

    return exportMethod.definition.url
            .replace('{customer}', parsedArgs.customer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
exportMethod.get = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: exportMethod.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
exportMethod.head = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: exportMethod.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
    const exportMethodForm = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: exportMethod.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
        exportMethodForm.get = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: exportMethod.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::exportMethod
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:163
 * @route '/customers/{customer}/export'
 */
        exportMethodForm.head = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: exportMethod.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    exportMethod.form = exportMethodForm
/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::erase
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:202
 * @route '/customers/{customer}/erase'
 */
export const erase = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: erase.url(args, options),
    method: 'post',
})

erase.definition = {
    methods: ["post"],
    url: '/customers/{customer}/erase',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::erase
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:202
 * @route '/customers/{customer}/erase'
 */
erase.url = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { customer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { customer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    customer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        customer: typeof args.customer === 'object'
                ? args.customer.id
                : args.customer,
                }

    return erase.definition.url
            .replace('{customer}', parsedArgs.customer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::erase
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:202
 * @route '/customers/{customer}/erase'
 */
erase.post = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: erase.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::erase
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:202
 * @route '/customers/{customer}/erase'
 */
    const eraseForm = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: erase.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\CustomerController::erase
 * @see app/Modules/Customers/Http/Controllers/CustomerController.php:202
 * @route '/customers/{customer}/erase'
 */
        eraseForm.post = (args: { customer: string | { id: string } } | [customer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: erase.url(args, options),
            method: 'post',
        })
    
    erase.form = eraseForm
const customers = {
    index: Object.assign(index, index),
program: Object.assign(program, program),
show: Object.assign(show, show),
update: Object.assign(update, update),
points: Object.assign(points, points),
export: Object.assign(exportMethod, exportMethod),
erase: Object.assign(erase, erase),
}

export default customers