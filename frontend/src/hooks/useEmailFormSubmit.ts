import { IUrlWithStatus, TGroupWithStatus, TStepWithStatus } from '../types/foodTypes';

export default function formatEmailRecipe(
    dataName: string,
    dataSteps: TStepWithStatus[],
    dataIngredients: TGroupWithStatus[],
    dataUrls: IUrlWithStatus[]
) {
    const nameSection = `NÁZOV RECEPTU: ${dataName}`;

    const ingredientSection =
        dataIngredients?.length > 0
            ? `Suroviny: \n${dataIngredients
                  .map((group) => {
                      const groupTitle = group.groupName ? `${group.groupName}\n` : '';
                      const items = (group.ingredients || [])
                          .map(
                              (res, idx) =>
                                  `${idx + 1}.  ${res.quantity} ${res.units.unit} ${res.ingredientName.ingredient}`
                          )
                          .join('\n');
                      return `${groupTitle}${items}`;
                  })
                  .join('\n\n')}`
            : '';

    const stepsSection =
        dataSteps?.length > 0
            ? `Postup: \n${dataSteps.map((res, index) => `${index + 1}. ${res.step}`).join('\n')}`
            : '';

    const urlsSection =
        dataUrls?.length > 0
            ? `URL: \n${dataUrls.map((res, index) => `${index + 1}. ${res.url}`).join('\n')}`
            : '';

    return [
        `==============================\n${nameSection}\n------------------------------\n${ingredientSection}\n\n______________________________\n${stepsSection}\n\n______________________________\n${urlsSection ? `${urlsSection}\n==============================` : null}`,
    ]
        .filter(Boolean)
        .join('\n\n');
}
