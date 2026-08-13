import mongoose, { Schema, type Document } from 'mongoose';

export interface ISliderSlide {
  url: string;
  key: string;
}

export interface ISlider extends Document {
  desktopSlides: ISliderSlide[];
  phoneSlides: ISliderSlide[];
  createdAt: Date;
  updatedAt: Date;
}

const sliderSlideSchema = new Schema<ISliderSlide>(
  {
    url: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const sliderSchema = new Schema<ISlider>(
  {
    desktopSlides: { type: [sliderSlideSchema], default: [] },
    phoneSlides: { type: [sliderSlideSchema], default: [] },
  },
  { timestamps: true }
);

export const Slider = mongoose.models.Slider || mongoose.model<ISlider>('Slider', sliderSchema);
