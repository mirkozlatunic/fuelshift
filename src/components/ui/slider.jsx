import * as SliderPrimitive from '@radix-ui/react-slider'
import * as React from 'react'
import { clsx } from 'clsx'

const Slider = React.forwardRef(({ className, ...props }, ref) => {
  const [internalValue, setInternalValue] = React.useState(
    props.defaultValue ?? props.value ?? [0]
  )

  React.useEffect(() => {
    if (props.value !== undefined) {
      setInternalValue(props.value)
    }
  }, [props.value])

  const handleValueChange = (newValue) => {
    setInternalValue(newValue)
    props.onValueChange?.(newValue)
  }

  return (
    <SliderPrimitive.Root
      ref={ref}
      className={clsx(
        'relative flex w-full touch-none select-none items-center',
        className
      )}
      onValueChange={handleValueChange}
      {...props}
    >
      <SliderPrimitive.Track className="slider-track">
        <SliderPrimitive.Range className="slider-range" />
      </SliderPrimitive.Track>
      {internalValue?.map((_, index) => (
        <SliderPrimitive.Thumb key={index} className="slider-thumb" />
      ))}
    </SliderPrimitive.Root>
  )
})

Slider.displayName = 'Slider'

export { Slider }
