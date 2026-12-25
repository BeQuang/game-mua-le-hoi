import type { DatCanh } from './chung.ts';
import { hue } from './hue.ts';
import { tanSonNhat } from './tan-son-nhat.ts';
import { lySon } from './ly-son.ts';
import { saiGon } from './sai-gon.ts';
import { hoiAnNamTrung } from './hoi-an-nam-trung.ts';
import { tayBac } from './tay-bac.ts';
import { namBo } from './nam-bo.ts';

/** Địa danh theo vùng; thứ tự ở đây cũng là số xúc xắc của vùng nên chỉ thêm vào cuối. */
export const DAT_CANH: DatCanh[] = [hue, tanSonNhat, lySon, saiGon, hoiAnNamTrung, tayBac, namBo];
