from tensorflow.keras.models import load_model

model = load_model('saved_models/my_keras_model.h5')
model.summary()
