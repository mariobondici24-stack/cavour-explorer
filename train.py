from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense

# Crea un modello semplice per esempio
model = Sequential([
    Dense(10, activation='relu', input_shape=(20,)),
    Dense(1, activation='sigmoid')
])

# Compila il modello (necessario anche se non fai training)
model.compile(optimizer='adam', loss='binary_crossentropy')

# Salva il modello nella cartella "saved_models"
# Assicurati di avere la cartella "saved_models" già creata all'interno del progetto
model.save('saved_models/my_keras_model.h5')
print("Modello salvato correttamente!")
