import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/catalog/settings',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::index
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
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
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
export const storeCategory = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeCategory.url(options),
    method: 'post',
})

storeCategory.definition = {
    methods: ["post"],
    url: '/catalog/categories',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
storeCategory.url = (options?: RouteQueryOptions) => {
    return storeCategory.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
storeCategory.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeCategory.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
    const storeCategoryForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storeCategory.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:82
 * @route '/catalog/categories'
 */
        storeCategoryForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storeCategory.url(options),
            method: 'post',
        })
    
    storeCategory.form = storeCategoryForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
export const updateCategory = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateCategory.url(args, options),
    method: 'patch',
})

updateCategory.definition = {
    methods: ["patch"],
    url: '/catalog/categories/{category}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
updateCategory.url = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return updateCategory.definition.url
            .replace('{category}', parsedArgs.category.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
updateCategory.patch = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateCategory.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
    const updateCategoryForm = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateCategory.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:94
 * @route '/catalog/categories/{category}'
 */
        updateCategoryForm.patch = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateCategory.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    updateCategory.form = updateCategoryForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
export const destroyCategory = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyCategory.url(args, options),
    method: 'delete',
})

destroyCategory.definition = {
    methods: ["delete"],
    url: '/catalog/categories/{category}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
destroyCategory.url = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return destroyCategory.definition.url
            .replace('{category}', parsedArgs.category.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
destroyCategory.delete = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyCategory.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
    const destroyCategoryForm = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroyCategory.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyCategory
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:109
 * @route '/catalog/categories/{category}'
 */
        destroyCategoryForm.delete = (args: { category: string | { id: string } } | [category: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroyCategory.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroyCategory.form = destroyCategoryForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
export const storeTaxRate = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTaxRate.url(options),
    method: 'post',
})

storeTaxRate.definition = {
    methods: ["post"],
    url: '/catalog/tax-rates',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
storeTaxRate.url = (options?: RouteQueryOptions) => {
    return storeTaxRate.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
storeTaxRate.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTaxRate.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
    const storeTaxRateForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storeTaxRate.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::storeTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:122
 * @route '/catalog/tax-rates'
 */
        storeTaxRateForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storeTaxRate.url(options),
            method: 'post',
        })
    
    storeTaxRate.form = storeTaxRateForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
export const updateTaxRate = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateTaxRate.url(args, options),
    method: 'patch',
})

updateTaxRate.definition = {
    methods: ["patch"],
    url: '/catalog/tax-rates/{taxRate}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
updateTaxRate.url = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return updateTaxRate.definition.url
            .replace('{taxRate}', parsedArgs.taxRate.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
updateTaxRate.patch = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateTaxRate.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
    const updateTaxRateForm = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateTaxRate.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::updateTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:138
 * @route '/catalog/tax-rates/{taxRate}'
 */
        updateTaxRateForm.patch = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateTaxRate.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    updateTaxRate.form = updateTaxRateForm
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
export const destroyTaxRate = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTaxRate.url(args, options),
    method: 'delete',
})

destroyTaxRate.definition = {
    methods: ["delete"],
    url: '/catalog/tax-rates/{taxRate}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
destroyTaxRate.url = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return destroyTaxRate.definition.url
            .replace('{taxRate}', parsedArgs.taxRate.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
destroyTaxRate.delete = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTaxRate.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
    const destroyTaxRateForm = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroyTaxRate.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::destroyTaxRate
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:154
 * @route '/catalog/tax-rates/{taxRate}'
 */
        destroyTaxRateForm.delete = (args: { taxRate: string | { id: string } } | [taxRate: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroyTaxRate.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroyTaxRate.form = destroyTaxRateForm
const CatalogSettingsController = { index, storeCategory, updateCategory, destroyCategory, storeTaxRate, updateTaxRate, destroyTaxRate }

export default CatalogSettingsController