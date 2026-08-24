import style from '../assets/styles/components/FoodItem.module.css';
import default_err_image from '../image/default_image1.jpg';
import default_image from '../image/rodinne_recepty_logo_grey_dark.png';
import { FoodItemProps } from '../types/foodTypes';

export default function FoodItem(props: FoodItemProps) {
    // #####  1. DATA HOOKS & ROUTING  #####

    // #####  2. STATE  #######
    const food = props.food;
    const id = props.food.id;

    return (
        <>
            {
                <div
                    id={`food-${food.id}`}
                    className={style.foodItem}
                    onClick={() => props.handleNavToFood(id)}
                >
                    <div
                        className={`${style.imageContainer} ${food?.is_deleted ? style.deleted : ''}`}
                        style={{}}
                    >
                        <img
                            className={`${style.image} ${food?.is_deleted ? style.deleted : ''} ${!food?.thumbnail_url ? style.thumbnailMissing : ''}`}
                            loading="lazy"
                            src={food?.thumbnail_url || default_image}
                            alt="Nacitany obrazok"
                            onLoad={() => props.handleImgLoader()}
                            onError={(e) => {
                                props.handleImgLoader();
                                e.currentTarget.src = default_err_image;
                            }}
                            key={food.thumbnail_url}
                        />
                    </div>
                    <div className={style.foodName}>{props.food.name}</div>
                </div>
            }
        </>
    );
}
