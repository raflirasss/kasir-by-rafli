import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/restaurant',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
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
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
export const settings = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: settings.url(options),
    method: 'put',
})

settings.definition = {
    methods: ["put"],
    url: '/restaurant/settings',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
settings.url = (options?: RouteQueryOptions) => {
    return settings.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
settings.put = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: settings.url(options),
    method: 'put',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
    const settingsForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: settings.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
        settingsForm.put = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: settings.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    settings.form = settingsForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::storeTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
export const storeTable = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTable.url(options),
    method: 'post',
})

storeTable.definition = {
    methods: ["post"],
    url: '/restaurant/tables',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::storeTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
storeTable.url = (options?: RouteQueryOptions) => {
    return storeTable.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::storeTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
storeTable.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTable.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::storeTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
    const storeTableForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storeTable.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::storeTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
        storeTableForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storeTable.url(options),
            method: 'post',
        })
    
    storeTable.form = storeTableForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::updateTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
export const updateTable = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateTable.url(args, options),
    method: 'patch',
})

updateTable.definition = {
    methods: ["patch"],
    url: '/restaurant/tables/{table}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::updateTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
updateTable.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return updateTable.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::updateTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
updateTable.patch = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateTable.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::updateTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
    const updateTableForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateTable.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::updateTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
        updateTableForm.patch = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateTable.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    updateTable.form = updateTableForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroyTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
export const destroyTable = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTable.url(args, options),
    method: 'delete',
})

destroyTable.definition = {
    methods: ["delete"],
    url: '/restaurant/tables/{table}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroyTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
destroyTable.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return destroyTable.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroyTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
destroyTable.delete = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTable.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroyTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
    const destroyTableForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroyTable.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroyTable
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
        destroyTableForm.delete = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroyTable.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroyTable.form = destroyTableForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
export const qr = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: qr.url(options),
    method: 'get',
})

qr.definition = {
    methods: ["get","head"],
    url: '/restaurant/qr',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.url = (options?: RouteQueryOptions) => {
    return qr.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: qr.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: qr.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
    const qrForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: qr.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
        qrForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: qr.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
        qrForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: qr.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    qr.form = qrForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotateQr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
export const rotateQr = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotateQr.url(args, options),
    method: 'post',
})

rotateQr.definition = {
    methods: ["post"],
    url: '/restaurant/tables/{table}/rotate-qr',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotateQr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
rotateQr.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return rotateQr.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotateQr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
rotateQr.post = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotateQr.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotateQr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
    const rotateQrForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: rotateQr.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotateQr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
        rotateQrForm.post = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: rotateQr.url(args, options),
            method: 'post',
        })
    
    rotateQr.form = rotateQrForm
const RestaurantController = { index, settings, storeTable, updateTable, destroyTable, qr, rotateQr }

export default RestaurantController