import importlib.util
from pathlib import Path
import unittest

P=Path(__file__).with_name('image-edit-colab.py')
spec=importlib.util.spec_from_file_location('image_edit_colab',P)
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class ImageEditConformanceTests(unittest.TestCase):
    def test_missing_zero_conditioning_fails_before_gpu_generation(self):
        for candidate in [object(),type('OldTransformer',(),{'zero_cond_t':False})()]:
            with self.assertRaisesRegex(RuntimeError,'zero_cond_t'):
                module.require_zero_cond_t(candidate)
    def test_implemented_zero_conditioning_is_required(self):
        module.require_zero_cond_t(type('NewTransformer',(),{'zero_cond_t':True})())
    def test_supported_diffusers_is_pinned(self):
        self.assertIn('diffusers==0.37.0',module.PACKAGES)
        self.assertNotIn('diffusers==0.36.0',module.PACKAGES)

if __name__=='__main__':unittest.main()
