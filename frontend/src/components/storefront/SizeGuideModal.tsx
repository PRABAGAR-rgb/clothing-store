import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { MenswearCategorySlug } from '@/types/product';

export interface SizeGuideModalProps {
  open: boolean;
  category: MenswearCategorySlug;
  onClose: () => void;
}

export function SizeGuideModal({ open, category, onClose }: SizeGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isJeans = category === 'jeans' || category === 'denim';
  const isFootwear = category === 'footwear';

  return (
    <div
      className="size-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="size-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
      >
        <div className="size-modal__header">
          <div>
            <span className="eyebrow">SWAG FASHION · Men’s Sizing</span>
            <h2 id="size-guide-title" className="size-modal__title">
              {isFootwear
                ? 'Men’s Footwear Size Guide'
                : isJeans
                  ? 'Men’s Denim & Jeans Size Guide'
                  : 'Men’s Tops & Outerwear Size Guide'}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close size guide"
            onClick={onClose}
          >
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        <div className="size-modal__body">
          {isFootwear ? (
            <table className="size-table">
              <thead>
                <tr>
                  <th scope="col">Indian Size</th>
                  <th scope="col">US Men’s</th>
                  <th scope="col">EU</th>
                  <th scope="col">Foot Length (cm)</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>6</td><td>7</td><td>40</td><td>25.0</td></tr>
                <tr><td>7</td><td>8</td><td>41</td><td>25.8</td></tr>
                <tr><td>8</td><td>9</td><td>42</td><td>26.6</td></tr>
                <tr><td>9</td><td>10</td><td>43</td><td>27.5</td></tr>
                <tr><td>10</td><td>11</td><td>44</td><td>28.3</td></tr>
                <tr><td>11</td><td>12</td><td>45</td><td>29.1</td></tr>
                <tr><td>12</td><td>13</td><td>46</td><td>29.9</td></tr>
              </tbody>
            </table>
          ) : isJeans ? (
            <table className="size-table">
              <thead>
                <tr>
                  <th scope="col">Tag Size (W×L)</th>
                  <th scope="col">Waist (in)</th>
                  <th scope="col">Inseam (in)</th>
                  <th scope="col">Thigh (in)</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>28x30</td><td>29.0</td><td>30.0</td><td>22.5</td></tr>
                <tr><td>30x30 / 30x32</td><td>31.0</td><td>30.0 / 32.0</td><td>23.5</td></tr>
                <tr><td>32x30 / 32x32</td><td>33.0</td><td>30.0 / 32.0</td><td>24.5</td></tr>
                <tr><td>34x32</td><td>35.0</td><td>32.0</td><td>25.5</td></tr>
                <tr><td>36x32</td><td>37.0</td><td>32.0</td><td>26.5</td></tr>
              </tbody>
            </table>
          ) : (
            <table className="size-table">
              <thead>
                <tr>
                  <th scope="col">Size</th>
                  <th scope="col">Chest (in)</th>
                  <th scope="col">Shoulder (in)</th>
                  <th scope="col">Length (in)</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>XS</td><td>38 – 40</td><td>17.5</td><td>26.5</td></tr>
                <tr><td>S</td><td>40 – 42</td><td>18.3</td><td>27.5</td></tr>
                <tr><td>M</td><td>42 – 44</td><td>19.1</td><td>28.5</td></tr>
                <tr><td>L</td><td>44 – 46</td><td>20.0</td><td>29.5</td></tr>
                <tr><td>XL</td><td>46 – 48</td><td>20.8</td><td>30.5</td></tr>
                <tr><td>XXL</td><td>48 – 51</td><td>21.6</td><td>31.5</td></tr>
              </tbody>
            </table>
          )}

          <p className="size-modal__note">
            Measurements are garment specifications. For oversized drop-shoulder silhouettes, take
            your normal size for the intended boxy drape or size down for a closer fit.
          </p>
        </div>
      </div>
    </div>
  );
}
