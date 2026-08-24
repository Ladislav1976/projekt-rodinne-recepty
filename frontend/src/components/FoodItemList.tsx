import FoodItem from './FoodItem';
import style from '../assets/styles/components/FoodItemList.module.css';

import { FoodItemListProps, IFoodFromFoodsQf } from '../types/foodTypes';
import PaginationPanel from './PaginationPanel';

export default function FoodItemList(props: FoodItemListProps) {
    const isMobile = props.isMobile;
    const foods = props.foods;
    const page = props.page;
    const foodsQf = props.foodsQf;

    return (
        <>
            <div className={style.foodItemList}>
                <div className={style.foodItemListContainer}>
                    {(foods || []).map((food: IFoodFromFoodsQf) => {
                        return (
                            <FoodItem
                                food={food}
                                key={food.id}
                                handleImgLoader={props.handleImgLoader}
                                location={props.location}
                                handleNavToFood={props.handleNavToFood}
                            />
                        );
                    })}
                </div>
                <PaginationPanel
                    pageChange={props.pageChange}
                    page={page}
                    isMobile={isMobile}
                    itemsQf={foodsQf}
                    pageSizeChange={props.pageSizeChange}
                    pageSize={props.pageSize}
                />
            </div>
        </>
    );
}
