/*
  Файл index.js является точкой входа в наше приложение
  и только он должен содержать логику инициализации нашего приложения
  используя при этом импорты из других файлов

  Из index.js не допускается что то экспортировать
*/

import "../pages/index.css";
import { createCardElement } from "./components/card.js";
import {
  openModalWindow,
  closeModalWindow,
  setCloseModalWindowEventListeners,
} from "./components/modal.js";
import {
  getUserInfo,
  getCardList,
  setUserInfo,
  setUserAvatar,
  addCard,
  deleteCard,
  changeLikeCardStatus,
} from "./components/api.js";

let currentUserId = null;

const placesWrap = document.querySelector(".places__list");
const profileFormModalWindow = document.querySelector(".popup_type_edit");
const profileForm = profileFormModalWindow.querySelector(".popup__form");
const profileTitleInput = profileForm.querySelector(".popup__input_type_name");
const profileDescriptionInput = profileForm.querySelector(
  ".popup__input_type_description"
);
const profileSubmitButton = profileForm.querySelector(".popup__button");

const cardFormModalWindow = document.querySelector(".popup_type_new-card");
const cardForm = cardFormModalWindow.querySelector(".popup__form");
const cardNameInput = cardForm.querySelector(".popup__input_type_card-name");
const cardLinkInput = cardForm.querySelector(".popup__input_type_url");
const cardSubmitButton = cardForm.querySelector(".popup__button");

const imageModalWindow = document.querySelector(".popup_type_image");
const imageElement = imageModalWindow.querySelector(".popup__image");
const imageCaption = imageModalWindow.querySelector(".popup__caption");

const openProfileFormButton = document.querySelector(".profile__edit-button");
const openCardFormButton = document.querySelector(".profile__add-button");

const profileTitle = document.querySelector(".profile__title");
const profileDescription = document.querySelector(".profile__description");
const profileAvatar = document.querySelector(".profile__image");

const avatarFormModalWindow = document.querySelector(".popup_type_edit-avatar");
const avatarForm = avatarFormModalWindow.querySelector(".popup__form");
const avatarInput = avatarForm.querySelector(".popup__input");
const avatarSubmitButton = avatarForm.querySelector(".popup__button");

const removeCardModalWindow = document.querySelector(".popup_type_remove-card");
const removeCardForm = removeCardModalWindow.querySelector(".popup__form");
const removeCardSubmitButton = removeCardForm.querySelector(".popup__button");
const removeCardConfirmButtonDefaultText = removeCardSubmitButton.textContent;

const cardInfoModalWindow = document.querySelector(".popup_type_info");
const cardInfoModalTitle = cardInfoModalWindow.querySelector(".popup__title");
const cardInfoModalInfoList = cardInfoModalWindow.querySelector(".popup__info");
const cardInfoModalText = cardInfoModalWindow.querySelector(".popup__text");
const cardInfoModalLikesList = cardInfoModalWindow.querySelector(".popup__list");

let cardPendingDeleteId = null;
let cardPendingDeleteElement = null;

const formatDate = (date) =>
  date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const createInfoString = (term, description) => {
  const template = document.getElementById("popup-info-definition-template");
  const item = template.content
    .querySelector(".popup__info-item")
    .cloneNode(true);
  item.querySelector(".popup__info-term").textContent = term;
  item.querySelector(".popup__info-description").textContent = description;
  return item;
};

const setProfileFromUserData = (userData) => {
  profileTitle.textContent = userData.name;
  profileDescription.textContent = userData.about;
  profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
};

const handlePreviewPicture = ({ name, link }) => {
  imageElement.src = link;
  imageElement.alt = name;
  imageCaption.textContent = name;
  openModalWindow(imageModalWindow);
};

const handleLikeClick = (likeButton, likeCountElement, card) => {
  const isLiked = card.likes.some((user) => user._id === currentUserId);
  changeLikeCardStatus(card._id, isLiked)
    .then((updatedCard) => {
      card.likes = updatedCard.likes;
      likeCountElement.textContent = updatedCard.likes.length;
      const likedNow = updatedCard.likes.some(
        (user) => user._id === currentUserId
      );
      likeButton.classList.toggle("card__like-button_is-active", likedNow);
    })
    .catch((err) => {
      console.log(err);
    });
};

const handleDeleteCardRequest = (cardElement, cardId) => {
  cardPendingDeleteId = cardId;
  cardPendingDeleteElement = cardElement;
  removeCardSubmitButton.textContent = removeCardConfirmButtonDefaultText;
  removeCardSubmitButton.disabled = false;
  openModalWindow(removeCardModalWindow);
};

const handleInfoClick = (cardId) => {
  getCardList()
    .then((cards) => {
      const cardData = cards.find((c) => c._id === cardId);
      if (!cardData) {
        return;
      }

      cardInfoModalTitle.textContent = cardData.name;
      cardInfoModalInfoList.replaceChildren();
      cardInfoModalInfoList.append(
        createInfoString(
          "Дата создания:",
          formatDate(new Date(cardData.createdAt))
        ),
        createInfoString("Автор:", cardData.owner.name),
        createInfoString("Описание автора:", cardData.owner.about)
      );

      cardInfoModalLikesList.replaceChildren();
      if (cardData.likes.length) {
        cardInfoModalText.textContent = "Лайкнули:";
        const userTemplate = document.getElementById(
          "popup-info-user-preview-template"
        );
        cardData.likes.forEach((user) => {
          const li = userTemplate.content
            .querySelector(".popup__list-item")
            .cloneNode(true);
          li.textContent = user.name;
          cardInfoModalLikesList.append(li);
        });
      } else {
        cardInfoModalText.textContent = "";
      }

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
    });
};

const renderCard = (cardData) => {
  placesWrap.append(
    createCardElement(cardData, currentUserId, {
      onPreviewPicture: handlePreviewPicture,
      onLikeIcon: handleLikeClick,
      onDeleteCard: handleDeleteCardRequest,
      onInfoClick: handleInfoClick,
    })
  );
};

const setButtonLoading = (button, isLoading, loadingText, defaultText) => {
  if (isLoading) {
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = defaultText;
    button.disabled = false;
  }
};

const handleProfileFormSubmit = (evt) => {
  evt.preventDefault();
  const defaultText = profileSubmitButton.textContent;
  setButtonLoading(profileSubmitButton, true, "Сохранение...", defaultText);
  setUserInfo({
    name: profileTitleInput.value,
    about: profileDescriptionInput.value,
  })
    .then((userData) => {
      setProfileFromUserData(userData);
      closeModalWindow(profileFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      setButtonLoading(profileSubmitButton, false, "", defaultText);
    });
};

const handleAvatarFromSubmit = (evt) => {
  evt.preventDefault();
  const defaultText = avatarSubmitButton.textContent;
  setButtonLoading(avatarSubmitButton, true, "Сохранение...", defaultText);
  setUserAvatar({
    avatar: avatarInput.value,
  })
    .then((userData) => {
      setProfileFromUserData(userData);
      closeModalWindow(avatarFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      setButtonLoading(avatarSubmitButton, false, "", defaultText);
    });
};

const handleCardFormSubmit = (evt) => {
  evt.preventDefault();
  const defaultText = cardSubmitButton.textContent;
  setButtonLoading(cardSubmitButton, true, "Создание...", defaultText);
  addCard({
    name: cardNameInput.value,
    link: cardLinkInput.value,
  })
    .then((newCard) => {
      renderCard(newCard);
      closeModalWindow(cardFormModalWindow);
      cardForm.reset();
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      setButtonLoading(cardSubmitButton, false, "", defaultText);
    });
};

const handleRemoveCardFormSubmit = (evt) => {
  evt.preventDefault();
  if (!cardPendingDeleteId || !cardPendingDeleteElement) {
    return;
  }
  setButtonLoading(
    removeCardSubmitButton,
    true,
    "Удаление...",
    removeCardConfirmButtonDefaultText
  );
  deleteCard(cardPendingDeleteId)
    .then(() => {
      cardPendingDeleteElement.remove();
      cardPendingDeleteElement = null;
      cardPendingDeleteId = null;
      closeModalWindow(removeCardModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      setButtonLoading(
        removeCardSubmitButton,
        false,
        "",
        removeCardConfirmButtonDefaultText
      );
    });
};

profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFromSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardFormSubmit);

openProfileFormButton.addEventListener("click", () => {
  profileTitleInput.value = profileTitle.textContent;
  profileDescriptionInput.value = profileDescription.textContent;
  openModalWindow(profileFormModalWindow);
});

profileAvatar.addEventListener("click", () => {
  avatarForm.reset();
  openModalWindow(avatarFormModalWindow);
});

openCardFormButton.addEventListener("click", () => {
  cardForm.reset();
  openModalWindow(cardFormModalWindow);
});

const allPopups = document.querySelectorAll(".popup");
allPopups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});

Promise.all([getCardList(), getUserInfo()])
  .then(([cards, userData]) => {
    currentUserId = userData._id;
    setProfileFromUserData(userData);
    cards.forEach(renderCard);
  })
  .catch((err) => {
    console.log(err);
  });
