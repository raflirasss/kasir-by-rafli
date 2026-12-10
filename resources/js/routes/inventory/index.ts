import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
import items from './items'
import opname from './opname'
import recipes9f3ab8 from './recipes'
import suppliers from './suppliers'
import purchases from './purchases'
import transfers from './transfers'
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
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
export const movements = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: movements.url(options),
    method: 'get',
})

movements.definition = {
    methods: ["get","head"],
    url: '/inventory/movements',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
movements.url = (options?: RouteQueryOptions) => {
    return movements.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
movements.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: movements.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
movements.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: movements.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
    const movementsForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: movements.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
        movementsForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: movements.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\StockMovementController::movements
 * @see app/Modules/Inventory/Http/Controllers/StockMovementController.php:20
 * @route '/inventory/movements'
 */
        movementsForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: movements.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    movements.form = movementsForm
/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
export const recipes = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: recipes.url(options),
    method: 'get',
})

recipes.definition = {
    methods: ["get","head"],
    url: '/inventory/recipes',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
recipes.url = (options?: RouteQueryOptions) => {
    return recipes.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
recipes.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: recipes.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
recipes.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: recipes.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
    const recipesForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: recipes.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
        recipesForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: recipes.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::recipes
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
        recipesForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: recipes.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    recipes.form = recipesForm
const inventory = {
    index: Object.assign(index, index),
items: Object.assign(items, items),
movements: Object.assign(movements, movements),
opname: Object.assign(opname, opname),
recipes: Object.assign(recipes, recipes9f3ab8),
suppliers: Object.assign(suppliers, suppliers),
purchases: Object.assign(purchases, purchases),
transfers: Object.assign(transfers, transfers),
}

export default inventory